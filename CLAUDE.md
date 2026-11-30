# Diretrizes do projeto Gabriel & Naomy

Site estático (HTML + CSS + JS clássico, sem build). GSAP 3.12.5 via cdnjs. Fontes: Montserrat (títulos, números, rótulos) e DM Sans (corpo, botões, campos).

## Regras de design
- Use só os tokens de `css/tokens.css`. A cor da marca é o vermelho-paixão `--brand-500/600`, usada em cerca de 10% da tela (ação primária, número principal, destaque). Os neutros são off-white rosado e quase preto da marca.
- Degradês só radiais e na própria cor da marca. Nada de roxo→azul, emojis em títulos ou "pílulas" de status estático.
- Títulos em 2 linhas curtas, com a segunda em `.dim` (45%). Kicker em maiúsculas com +0.25em acima. Números com `tabular-nums`.
- Espaços na base 4. Raios: campo 14, card 24, destaque/modal 28, botão em pílula.
- O mascote (`Mascot.svg({ mood })`) é a linguagem visual do site. Humores: feliz, apaixonado, rindo, tranquilo, saudade.

## Movimento
- Mola (`elastic.out(1, .62)` / `(1, .8)`) para ações do usuário. `power4.out` para entradas.
- Anime só transform e opacity. Animação contínua (CSS) e de interação (GSAP) nunca no mesmo elemento: use um wrapper.
- Respeite `prefers-reduced-motion`.
- Modais e toasts têm um `setTimeout` de segurança para nunca ficarem presos se a animação não rodar.

## Dados e segurança
- Toda leitura e escrita passa por `Store` (`js/store.js`). Para trocar de backend, troque o adaptador e não mexa na interface.
- O repositório é público: nunca coloque o e-mail, a senha ou chaves `service_role` no código. O login guarda só um hash PBKDF2.
- Itens de demonstração têm `example: true` e aparecem marcados como "Exemplo".
- Marcos são momentos com `milestone: true` (ou da categoria `primeira`, a não ser que `milestone: false`). Use `isMilestone()`.
- Avisos no celular: `js/notify.js` + `sw.js` + a função `supabase/functions/notify`. Ao criar algo novo, chame `Notify.event({ title, body, url })` e nunca mande o texto de uma cartinha. As chaves privadas (VAPID, CRON_SECRET) ficam só no `segredos-supabase.txt` (gitignored) e nos Secrets do Supabase.
- Commits saem só como gabriel-giovanini, sem linha de coautoria.
- As fotos usam o bucket privado `fotos` (`supabase/storage.sql`) e passam sempre por `Photos` (`js/photos.js`). Os itens guardam `photos: [{ path, w, h }]`. Para mostrar uma foto, use `<img data-photo="path">`, e `Photos.hydrate()` preenche os links temporários. Ao excluir um item, apague as fotos dele.
