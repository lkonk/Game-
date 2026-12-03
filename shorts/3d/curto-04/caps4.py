import json, difflib, re, unicodedata
W=json.load(open('/home/user/game-/shorts/audio/curto-04-hindenburg-3d.mp3.json'))['words']
TEXT="""E se você estivesse dentro do maior dirigível do mundo… trinta e quatro segundos antes de virar uma bola de *fogo?*
Seis de maio de mil novecentos e trinta e sete. Nova Jérsei.
O Hindenburg se prepara para pousar.
Ele flutua graças a duzentos mil metros cúbicos de *hidrogênio.*
Um gás altamente *inflamável.*
Uma faísca estática. A cauda…
Em segundos, o fogo *engole* a estrutura. Trinta metros do chão.
Escolha *UM.* A: pular da janela agora, antes que ele toque o solo. Ou B: esperar a cabine encostar na terra para sair andando.
*A!* Pular agora. Quem esperou para descer ficou preso sob a estrutura metálica em chamas e o teto derretido.
Você cai na areia. Mas o calor insuportável e a fumaça *preta* fecham tudo em volta.
Escolha *DOIS.* A: correr contra o vento, longe da fumaça. Ou B: correr a favor do vento, para longe do casco.
*A!* Contra o vento. A fumaça tóxica e o fogo avançam na direção do vento. Correr contra ele tira você da zona de calor em segundos.
Você escapa da nuvem de fogo… e *sobrevive.*
Trinta e seis pessoas morreram naquele dia, encerrando para sempre a era dos dirigíveis de passageiros.
Comenta *SALTAR* se acertou as duas.
O próximo será… um desastre *nuclear.*"""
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
FIX={'E':[(0.06,0.18)],'B:':[(28.95,29.1),(50.27,50.54)],'*A!*':[(34.67,34.91),(55.84,56.08)],'Ou':[(28.75,28.85),(50.12,50.27)]}
seen={}
for k,t in enumerate(toks):
    if t in FIX:
        i=seen.get(t,0)
        if i<len(FIX[t]): T[k]=FIX[t][i]; seen[t]=i+1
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
    out.append([max(0,round(s-0.04,2)),txt,round(min(end,77.3),2)])
open('/home/user/game-/shorts/3d/curto-04/src/captions.js','w').write('// gerado por caps4.py a partir das palavras do áudio\nexport const CAPTIONS = '+json.dumps(out,ensure_ascii=False)+';\n')
print(len(out))
for c in out: print(c)
