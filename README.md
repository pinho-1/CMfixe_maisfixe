# CMfixe

Jogo 3D no browser passado em Campo Maior. Joga-se em https://rafaelvictorino04.github.io/CMfixe/

## Queres ajudar?

Não precisas de acesso ao repositório: trabalhas na tua cópia (fork) e envias um pull request.

1. Faz **Fork** no GitHub (botão no canto superior direito).
2. Descarrega a tua cópia, trocando `O-TEU-NOME` pelo teu nome no GitHub:

   ```
   git clone https://github.com/O-TEU-NOME/CMfixe.git
   cd CMfixe
   ```

3. Cria um ramo a partir do `main`, com um nome que diga o que vais fazer:

   ```
   git checkout -b nome-da-mudanca
   ```

4. Faz as mudanças e experimenta o jogo (ver abaixo).
5. Guarda e envia para a tua cópia:

   ```
   git add .
   git commit -m "O que mudou"
   git push -u origin nome-da-mudanca
   ```

6. Abre a tua cópia no GitHub, carrega em **Compare & pull request** e confirma que vai para o `main` de `rafaelvictorino04/CMfixe`. Escreve o que mudou e, se se vir no jogo, junta uma imagem.

## Correr o jogo no computador

Precisas do [Git](https://git-scm.com/downloads) e do [Python 3](https://www.python.org/downloads/). Não há nada para instalar nem compilar. Na pasta `CMfixe`:

```
python3 -m http.server
```

No Windows, se `python3` não funcionar, usa `py -m http.server`.

Abre http://localhost:8000/game/ e escolhe **Jogar sozinho**. Abrir o `index.html` com dois cliques não funciona. Se mudaste um ficheiro e não vês a diferença, recarrega com Ctrl+F5.

## Regras para não chocarmos uns com os outros

- Parte sempre do `main`. Os outros ramos, como o `animacoes`, são antigos e já estão todos juntos ao `main`.
- Uma mudança por pull request, e pequena. Diz aos outros em que ficheiro vais mexer.
- Não mudes o número em `game/js/versao.js`: sobe quando a mudança é junta.
- Antes de começares uma mudança nova, carrega em **Sync fork** na tua cópia, no GitHub, e no computador faz `git checkout main` e `git pull`.
- Não uses um formatador automático nos ficheiros: muda linhas que não são tuas e cria conflitos.

## Onde está cada coisa

- `game/`: o jogo (three.js, sem passo de compilação). O código está em `game/js/`.
- `ferramentas/`: scripts que geram os dados do mapa e testes. Não são precisos para correr o jogo.
- `notas/`: apontamentos sobre as ruas e as casas.
