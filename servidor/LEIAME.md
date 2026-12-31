# Servidor do CMfixe

Serve o jogo e liga os jogadores por WebSocket, em vez de P2P. Aguenta salas de até 50 jogadores.

## Como funciona

- **O jogo** é descarregado do GitHub (`rafaelvictorino04/CMfixe`, ramo `main`) para `dados/jogo`. Atualiza-se de 5 em 5 minutos e, com o webhook configurado, 2 segundos depois de cada merge no `main`.
- **O próprio servidor:** com `CODIGO_DO_REPO=1`, o servidor corre o `servidor/servidor.js` do `main` e reinicia-se sozinho quando ele muda. Se uma versão nova falhar 5 vezes seguidas ao arrancar, volta à versão que veio na imagem até o `main` mudar outra vez. Se o `package.json` ganhar dependências novas, é preciso reconstruir a imagem (`docker compose up -d --build`).
- **A ligação:** o `game/js/rede.js` liga-se a este servidor, quer o jogo seja aberto daqui quer pelo GitHub Pages. Se o servidor não responder em 4 segundos, volta ao P2P. Com `?p2p` no endereço, o servidor é ignorado.

## O que poupa rede e CPU

- A cada 50 ms, cada jogador recebe numa só mensagem os estados novos dos outros.
- O ritmo depende da distância: a menos de 450 m chegam todos os estados (10 por segundo), até 1500 m cerca de 3 por segundo, e mais longe cerca de 1,4 por segundo. Os recados do jogo (tiros, dano), que duram 1,5 s, chegam sempre.
- Dos carros e das pessoas que cada jogador partilha (`co` e `pe`), cada um só recebe os que estão a menos de 450 m de si.
- As mensagens vão comprimidas (permessage-deflate).
- Teste de carga com 50 jogadores na mesma sala, todos num quadrado de 600 m (o pior caso): cerca de 90 KB/s por jogador e 36 Mbit/s a sair do servidor, com menos de metade de um núcleo de CPU.

## Instalar

```bash
git clone https://github.com/rafaelvictorino04/CMfixe.git /tmp/cmfixe && sudo cp -r /tmp/cmfixe/servidor /srv/docker/cmfixe
sudo mkdir -p /srv/docker/cmfixe/dados && sudo chown -R 1000:1000 /srv/docker/cmfixe
cd /srv/docker/cmfixe && docker compose up -d --build
```

- Em casa: http://IP-DO-SERVIDOR:8787/game/ (sem HTTPS o browser não deixa usar o microfone)
- De fora, sem abrir portas: `sudo tailscale funnel --bg 8787`. O endereço aparece em `tailscale funnel status`. Se o endereço mudar, atualiza a constante `SERVIDOR` no `game/js/rede.js`.
- Estado e tráfego: `/saude`

## Webhook do GitHub (atualizar logo a seguir a cada merge)

1. No servidor, nesta pasta: `echo "WEBHOOK_SEGREDO=$(openssl rand -hex 20)" | sudo tee .env`, e depois `docker compose up -d`.
2. No GitHub, vai a **Settings → Webhooks → Add webhook**:
   - Payload URL: `https://<endereço do Funnel>/github`
   - Content type: `application/json`
   - Secret: o segredo do passo 1
   - Eventos: só o push
