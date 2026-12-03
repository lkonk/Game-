import json, difflib, re, unicodedata
W=json.load(open('/home/user/game-/shorts/audio/curto-07-tsunami.mp3.json'))['words']
TEXT="""E se o mar *sumisse* da sua frente… e todo mundo fosse atrás dele?
Vinte e seis de dezembro de dois mil e quatro. Tailândia. Praia cheia de turistas.
Pouco antes, um terremoto de magnitude *NOVE* rasgou o fundo do Oceano Índico.
Na areia… ninguém sentiu nada.
Então a água *recua.* Centenas de metros.
Peixes se debatem na areia molhada.
Escolha *UM.* A: sair da praia agora. B: chegar mais perto pra ver.
*A!* O mar recuando é o *aviso.* Uma menina de dez anos lembrou da aula de geografia… e esvaziou uma praia inteira.
Você corre. Atrás de você, um *ronco.* Uma linha branca cresce no horizonte.
Não dá tempo de chegar no morro.
Escolha *DOIS.* A: pegar o carro e fugir pela estrada da costa. B: subir até o último andar do hotel de concreto.
*B!* A estrada da costa ficou no caminho da água.
Nos andares altos dos prédios de concreto… muita gente escapou.
A onda passa por baixo dos seus pés… e você *sobrevive.*
Mais de duzentas e vinte mil pessoas morreram, em catorze países.
Comenta *SUBIR* se acertou as duas.
Amanhã… o perigo está *fora* da Terra."""
toks=TEXT.split()
def norm(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if c.isalpha()); return s
A=[norm(t) for t in toks]; B=[norm(w['w']) for w in W]
sm=difflib.SequenceMatcher(None,A,B,autojunk=False)
T=[None]*len(toks)
for op,i1,i2,j1,j2 in sm.get_opcodes():
    if op=='equal':
        for k in range(i2-i1): T[i1+k]=(W[j1+k]['s'],W[j1+k]['e'])
    elif op=='replace':
        s=W[j1]['s']; e=W[j2-1]['e']; L=sum(len(A[k])+1 for k in range(i1,i2)); acc=0
        for k in range(i1,i2):
            a=s+(e-s)*acc/L; acc+=len(A[k])+1; T[k]=(round(a,2),round(s+(e-s)*acc/L,2))
for k in range(len(T)):
    if T[k] is None:
        p=next((T[q][1] for q in range(k-1,-1,-1) if T[q]),None); n=next((T[q][0] for q in range(k+1,len(T)) if T[q]),(p or 0)+0.3)
        if p is None: p=max(0,n-0.15)
        T[k]=(p,min(n,p+0.3))
FIX={'Peixes':[(19.98,20.44)],'B:':[(25.0,25.3),(46.91,47.2)],'*A!*':[(29.51,29.85)],'*B!*':[(52.15,52.5)],'E':[(0.06,0.2)],'se':[(0.2,0.42)]}
seen={}
for k,t in enumerate(toks):
    if t in FIX:
        i=seen.get(t,0)
        if i<len(FIX[t]): T[k]=FIX[t][i]; seen[t]=i+1
for k,t in enumerate(toks):
    if t=='*B!*': T[k+1]=(52.72,52.95); T[k+2]=(53.0,53.23)
for op,i1,i2,j1,j2 in sm.get_opcodes():
    if op!='equal': print(op,toks[i1:i2],[w['w'] for w in W[j1:j2]], T[i1:i2])
caps=[];cur=[];
def flush():
    global cur
    if cur:
        txt=' '.join(toks[k] for k in cur)
        caps.append([T[cur[0]][0],txt,T[cur[-1]][1]]); cur=[]
for k,t in enumerate(toks):
    if cur and (T[k][0]-T[cur[-1]][1]>0.35): flush()
    cur.append(k)
    clean=t.replace('*','')
    short=sum(len(toks[q].replace('*','')) for q in cur)
    if re.search(r'[.,!?…:]$',clean) or len(cur)>=3 or short>=11 or '*' in t: flush()
    elif len(cur)==2 and short>7: flush()
flush()
out=[]
for i,(s,txt,e) in enumerate(caps):
    nxt=caps[i+1][0] if i+1<len(caps) else e+0.6
    end=min(nxt, e+0.45)
    out.append([max(0,round(s-0.04,2)),txt,round(min(end,71.3),2)])
open('/home/user/game-/shorts/3d/curto-07/src/captions.js','w').write('// gerado por caps7.py a partir das palavras do áudio\nexport const CAPTIONS = '+json.dumps(out,ensure_ascii=False)+';\n')
print(len(out))
for c in out: print(c)
