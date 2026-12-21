# Escrito apenas a partir do texto do ADR (spec.md), sem ver nenhuma outra implementação.
import copy, hashlib, json, pathlib, random, re, sys
PREFIXO = b"reinhold/cadeia/1/sha-256\n"
FORMA = {k: re.compile(v) for k, v in {
    "valor": r"0|-?[1-9][0-9]*|-?(0|[1-9][0-9]*)\.[0-9]*[1-9]", "inteiro": r"0|[1-9][0-9]*",
    "texto": r"[\x21-\x7e]{1,300}", "ativo": r"rhsim:(0|[1-9][0-9]{0,31})/(slip44|token):(0|[1-9][0-9]{0,127})", "hex64": r"[0-9a-f]{64}", "id": r"[0-9a-f]{32}",
    "bool": r"[01]", "papel": r"disponivel|em_saque|carteira"}.items()}
# Depois da revisão entraram só recusas novas do texto (sinal, zero, limite de inteiro, registro e chave obrigatórios, CAIP-19 da rhsim) e saida_pos na confirmação.
# Um elo é sempre {tipo, posicao, anterior (hex), quando, operador, chave, corpo, registro}.
# corpo é uma lista de linhas; registro é None ou [nome, [[campo, valor], ...]].
CORPO = {"genese": ["id"], "ativo": ["ativo", "inteiro", "valor"],
         "conta": ["inteiro", "ativo", "bool"], "transacao": ["inteiro", "valor"]}
REGISTRO = {  # nome: (tipo do elo, campos na ordem); "?" marca campo opcional
    "ativo": ("ativo", "confirmacoes:inteiro"), "conta": ("conta", "papel:papel cliente:texto?"),
    "deposito": ("transacao", "cliente:texto ativo:ativo saida_txid:hex64 saida_pos:inteiro valor:valor"),
    "retencao": ("transacao", "saque:inteiro cliente:texto ativo:ativo retido:valor"),
    "confirmacao": ("transacao", "saque:inteiro enviado:valor saida_txid:hex64 saida_pos:inteiro"),
    "liberacao": ("transacao", "saque:inteiro entrada_txid:hex64 entrada_pos:inteiro gasta_por:hex64")}
REGISTRO = {n: (t, [(*c.rstrip("?").split(":"), c[-1] == "?") for c in s.split()]) for n, (t, s) in REGISTRO.items()}
def exige(cond, msg):
    if not cond: raise ValueError(msg)
def forma(nome, x):
    exige(isinstance(x, str) and FORMA[nome].fullmatch(x), f"fora da forma {nome}: {x!r}")
    exige(nome != "inteiro" or int(x) < 2 ** 63, "inteiro grande demais")
def positivo(x): return x != "0" and x[0] != "-"
def valida(e):
    exige(set(e) == {"tipo", "posicao", "anterior", "quando", "operador", "chave", "corpo", "registro"}, "chaves")
    exige(e["tipo"] in CORPO, "tipo desconhecido")
    forma("inteiro", e["posicao"]); forma("inteiro", e["quando"]); forma("texto", e["operador"])
    if e["chave"] is not None: forma("texto", e["chave"])
    gen = e["tipo"] == "genese"
    exige(gen == (e["posicao"] == "0"), "genese só na posição 0")
    exige(e["anterior"] == "" if gen else FORMA["hex64"].fullmatch(e["anterior"]), "hash anterior")
    exige(len(e["corpo"]) == 1 or (e["tipo"] == "transacao" and e["corpo"]), "quantidade de linhas")
    for linha in e["corpo"]:
        exige(len(linha) == len(CORPO[e["tipo"]]), "colunas")
        for f, x in zip(CORPO[e["tipo"]], linha): forma(f, x)
    exige(not gen or e["chave"] is None, "genese com chave")
    exige(all(l[1] != "0" for l in e["corpo"]) if e["tipo"] == "transacao" else e["tipo"] != "ativo" or positivo(e["corpo"][0][2]), "zero ou sinal")
    if e["registro"] is None: exige(e["tipo"] in ("genese", "transacao"), "falta registro"); return
    exige(not gen, "genese com registro"); d = dict(map(tuple, e["registro"][1]))
    exige(e["registro"][0] not in ("deposito", "retencao") or e["chave"] is not None, "pedido sem chave")
    exige(e["tipo"] != "conta" or ("cliente" in d) == (d.get("papel") != "carteira"), "papel e cliente")
    exige(all(positivo(d[c]) for c in ("valor", "retido", "enviado") if c in d), "valor não positivo")
    nome, campos = e["registro"]; resto = list(campos)
    exige(nome in REGISTRO and REGISTRO[nome][0] == e["tipo"], "registro não cabe neste tipo")
    for campo, f, opcional in REGISTRO[nome][1][:1 if nome == "liberacao" and len(resto) == 1 else None]:
        if resto and resto[0][0] == campo: forma(f, resto.pop(0)[1])
        else: exige(opcional, f"falta {campo}")
    exige(not resto, "campo desconhecido, repetido ou fora de ordem")
def N(k): return k.to_bytes(4, "big")
def T(x):
    b = x if isinstance(x, bytes) else x.encode("ascii")
    return N(len(b)) + b
def codifica(e):
    valida(e)
    s = PREFIXO + T(e["tipo"]) + T(e["posicao"]) + T(bytes.fromhex(e["anterior"])) + T(e["quando"]) + T(e["operador"])
    s += N(0) if e["chave"] is None else N(1) + T(e["chave"])
    if e["tipo"] == "transacao": s += N(len(e["corpo"]))
    s += b"".join(T(x) for linha in e["corpo"] for x in linha)
    if e["tipo"] == "genese": return s
    if e["registro"] is None: return s + N(0)
    nome, campos = e["registro"]; return s + N(1) + T(nome) + N(len(campos)) + b"".join(T(x) for par in campos for x in par)
def decodifica(b):
    exige(b.startswith(PREFIXO), "prefixo"); p = len(PREFIXO)
    def le(k):
        nonlocal p
        exige(p + k <= len(b), "faltam bytes"); p += k
        return b[p - k:p]
    n = lambda: int.from_bytes(le(4), "big")
    t = lambda: le(n()).decode("ascii")
    def presente():
        k = n(); exige(k in (0, 1), "marca de presença"); return k == 1
    e = {"tipo": t(), "posicao": t(), "anterior": le(n()).hex(), "quando": t(), "operador": t()}
    e["chave"] = t() if presente() else None
    exige(e["tipo"] in CORPO, "tipo desconhecido"); linhas = n() if e["tipo"] == "transacao" else 1
    e["corpo"] = [[t() for _ in CORPO[e["tipo"]]] for _ in range(linhas)]
    e["registro"] = [t(), [[t(), t()] for _ in range(n())]] if e["tipo"] != "genese" and presente() else None
    exige(p == len(b), "sobraram bytes"); valida(e)
    return e
def elo(tipo, pos, anterior, quando, corpo, registro=None, chave=None, operador="op-1"):
    return dict(tipo=tipo, posicao=str(pos), anterior=anterior, quando=str(quando), operador=operador,
                chave=chave, corpo=corpo, registro=registro)
def sorteia(r):
    g = {"inteiro": lambda: str(r.randrange(10 ** r.randint(1, 18))), "bool": lambda: r.choice("01"),
         "texto": lambda: "".join(chr(r.randint(0x21, 0x7e)) for _ in range(r.choice([1, 2, 9, 300]))),
         "hex64": lambda: r.randbytes(32).hex(), "ativo": lambda: f"rhsim:{r.randrange(99)}/{r.choice(['slip44', 'token'])}:{r.randrange(9999)}", "id": lambda: r.randbytes(16).hex(),
         "papel": lambda: r.choice(["disponivel", "em_saque", "carteira"]),
         "valor": lambda: "0" if r.random() < .1 else r.choice(["", "-"]) + str(r.randint(1, 10 ** 20))
                  if r.random() < .5 else r.choice(["", "-"]) + f"{r.randint(0, 99)}.{r.randint(0, 999):03d}{r.randint(1, 9)}"}
    tipo = r.choice(list(CORPO)); gen = tipo == "genese"
    corpo = [[g[f]() for f in CORPO[tipo]] for _ in range(r.randint(1, 6) if tipo == "transacao" else 1)]
    nomes = [n for n in REGISTRO if REGISTRO[n][0] == tipo]; reg = None
    if nomes and r.random() < .8:
        nome = r.choice(nomes)
        reg = [nome, [[c, g[f]()] for c, f, op in REGISTRO[nome][1] if not op or r.random() < .5]]
    return elo(tipo, 0 if gen else r.randint(1, 10 ** 12), "" if gen else g["hex64"](), g["inteiro"](), corpo, reg,
               r.choice([None, g["texto"]()]), g["texto"]())
A, Q = "rhsim:1/slip44:0", 1700000000000
ENTRADAS = [("genese", [["00112233445566778899aabbccddeeff"]], None, None),
    ("ativo", [[A, "8", "21000000"]], ["ativo", [["confirmacoes", "6"]]], None),
    ("conta", [["1", A, "0"]], ["conta", [["papel", "carteira"]]], None),
    ("conta", [["2", A, "1"]], ["conta", [["papel", "disponivel"], ["cliente", "c-1"]]], None),
    ("transacao", [["2", "1.5"], ["1", "-1.5"]], ["deposito", [["cliente", "c-1"], ["ativo", A],
        ["saida_txid", bytes(range(32)).hex()], ["saida_pos", "0"], ["valor", "1.5"]]], "ped-1")]
elos, saida, h = [], [], ""
for i, (tipo, corpo, reg, chave) in enumerate(ENTRADAS):
    elos.append(elo(tipo, i, h, Q + i, corpo, reg, chave)); b = codifica(elos[-1])
    h = hashlib.sha256(b).hexdigest(); saida.append((b.hex(), h)); print(i, tipo, len(b), h)
r = random.Random(38); todos = list(elos)
while len(todos) < 2005:
    x = sorteia(r)
    try: valida(x); todos.append(x)
    except ValueError: pass
exige(all(decodifica(codifica(e)) == e for e in todos), "ida e volta falhou"); print("ida e volta:", len(todos), "ok")
def recusa(f, x):
    try: return f(x) is None
    except ValueError: return True
ruins = [bytes.fromhex(saida[4][0]) + b"\0", bytes.fromhex(saida[4][0])[:-1]]  # sobra e falta de bytes
exige(all(recusa(decodifica, x) for x in ruins), "decodificador aceitou bytes ruins")
for v in ["1.50", "+1", "01", "-0", "1e3", ".5", "1.", "0.0", "1,5", "1\n", "", 1.5]:
    x = copy.deepcopy(elos[4]); x["corpo"][0][1] = v; exige(recusa(codifica, x), f"aceitou {v!r}")
casos = json.loads(pathlib.Path(__file__).with_name("recusas.json").read_text())
for c in casos:
    x = copy.deepcopy(elos[4]); x["registro"] = c.get("registro", x["registro"]); x["corpo"][0][1] = c.get("valor", x["corpo"][0][1]); x["chave"] = c.get("chave", x["chave"])
    exige(recusa(codifica, x), "aceitou " + c["nome"])
print("recusas: ok,", len(casos), "partilhadas")
arq = pathlib.Path(__file__).with_name("vetor.json")
if arq.exists():
    vetor = json.loads(arq.read_text()); certo = len(vetor) == len(saida)
    for i, (v, (b, h)) in enumerate(zip(vetor, saida)):
        print(i, "bytes", v["bytes"] == b, "hash", v["hash"] == h); certo &= (v["bytes"], v["hash"]) == (b, h)
    sys.exit(0 if certo else 1)
