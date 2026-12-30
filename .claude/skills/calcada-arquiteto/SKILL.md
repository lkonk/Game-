---
name: calcada-arquiteto
description: Usar antes de mudar a estrutura, a gravação, os comandos ou o ensaio de A Calçada dos Afogados em Godot.
---

# Arquitetura

O jogo em Godot vive em `lkonk/oakhaven-mundo-vfx`, pasta `calcada/`. Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

## Quem manda em quê
- `jogo/partida.gd`: estado e regras de números, sem nós. Campo novo entra em `CAMPOS`, com valor por omissão, para as partidas antigas abrirem.
- `jogo/dados_calcada.gd` e `dados/*.tres`: todos os números e textos. Nenhum número solto no combate.
- `jogo/vigilia_calcada.gd`: dia, tarde, noite, manhã. `jogo/mestre_calcada.gd`: quem ataca e quando.
- `jogo/jogo_calcada.gd`: liga as partes. O resto fala por sinais ou por métodos públicos.
- `mundo/`: terreno e lugares. Não sabe nada de combate.

## Regras
- Mudança grande num jogo que já existe: primeiro numa cópia que o William possa ver.
- Gravar é sempre por `Partida.grava()`: escreve à parte, confere e guarda a cópia.
- Ensaio é `partida.treino = true`. Nada grava enquanto estiver ligado.
- Inimigos, tiros e efeitos saem de reservas. Nada de `instantiate()` a meio da luta.
- Uma chamada `call()` estática na própria classe e inferência `:=` sem tipo dão erro: escrever o tipo.

## Antes de entregar
Carregar todos os scripts sem erro, jogar uma noite e uma semana inteira com um jogador automático, reabrir a partida a meio, testar no 4.3 e no 4.7.
