# Gabriel & Naomy

Site particular do casal para guardar dias, momentos, cartinhas e sonhos.

## Como abrir

Dê dois cliques em `index.html`. Não precisa instalar nada.

## O que tem

| Seção | O que faz |
|---|---|
| Login | E-mail e senha fixos. O mascote tapa os olhos quando você digita a senha. |
| Início | Contador de dias juntos, resumo e as últimas pastas. |
| Nossos dias | Uma pasta por data, numa linha do tempo ligada por um fio vermelho. Dentro de cada pasta ficam o texto, o humor do dia e os momentos daquele dia. |
| Calendário | O mês em grade. Dias com pasta, momento ou cartinha ficam coloridos, com cor mais forte quanto mais coisa no dia. Tocar num dia vazio cria a pasta dele. |
| Marcos | Quanto tempo faz cada momento marcante, de qualquer categoria. Mostra os dias, os anos, meses e dias, e o próximo aniversário. Em Momentos, ligue **Contar em Marcos**. |
| Momentos | Coleção com categorias e favoritos. Cada momento pode ficar dentro da pasta de um dia. |
| Cartinhas | Envelopes que se abrem com animação. |
| Sonhos | Lista de coisas para viver juntos, com progresso. |
| Ideias | O que ainda falta no site (lista em `js/ideas.js`). Cada um marca o que quer, e o que os dois quiserem sobe para o topo. |

Atalhos de teclado: `←` `→` trocam de seção, `N` cria um item novo na seção aberta e `Esc` fecha janelas.
No celular, também dá para deslizar o dedo para os lados e trocar de seção.

## Onde os dados ficam hoje

Enquanto `js/config.js` estiver vazio, os dados ficam **no navegador de cada aparelho** (localStorage), e o que for salvo no seu celular não aparece no computador.
Com o Supabase ligado (veja abaixo), tudo vai para a nuvem e os dois veem as mesmas memórias.

As fotos ficam no Supabase Storage, num espaço privado chamado `fotos`. Elas só funcionam com a nuvem ligada.

## Segurança (importante)

O repositório é **público**. Por isso o e-mail e a senha **não** estão escritos no código: fica guardado só um hash (PBKDF2) deles em `js/auth.js`.

Mesmo assim, num site estático o login funciona como uma porta trancada, não como um cofre.
A proteção de verdade vem com o Supabase:

1. Criar o usuário no **Supabase Auth** com o e-mail e a senha de vocês.
2. Ativar **RLS** (Row Level Security) em todas as tabelas, permitindo acesso só a usuários autenticados.
3. Trocar o login para `supabase.auth.signInWithPassword`.

Assim, mesmo que alguém veja o código, não consegue ler nenhuma memória sem a senha.

## Conectar o Supabase (passo a passo)

O site já está pronto para a nuvem. Faltam só estes passos no painel do Supabase (supabase.com/dashboard → seu projeto).

**1. Criar as tabelas.** Menu da esquerda → **SQL Editor** → **New query**. Copie todo o conteúdo de `supabase/schema.sql`, cole e clique em **Run**. A mensagem deve ser "Success. No rows returned".

**2. Fechar o cadastro.** **Authentication** → **Sign In / Providers**. Desligue **Allow new users to sign up** e salve. Isso impede que qualquer outra pessoa crie uma conta no seu projeto.

**3. Criar o usuário de vocês.** **Authentication** → **Users** → **Add user** → **Create new user**. Use o e-mail e a senha do site e marque **Auto Confirm User**.

**4. Copiar as chaves.** **Project Settings** → **API Keys** (a URL também aparece no botão **Connect**, no topo):
- **Project URL**: algo como `https://abcdxyz.supabase.co`;
- a chave **publishable** (`sb_publishable_…`) ou, na aba de chaves legadas, a **anon public** (`eyJ…`).

Não copie a **secret** nem a **service_role**.

**5. Colar no site.** Abra `js/config.js` e preencha:

```js
window.GN_CONFIG = {
  supabaseUrl: "https://abcdxyz.supabase.co",
  supabaseAnonKey: "sb_publishable_...",
};
```

**6. Entrar e enviar o que já existe.** Abra o site e faça login. Se este aparelho tiver memórias salvas só nele, o Início mostra **Enviar para a nuvem**. Clique uma vez em cada aparelho que tiver memórias.

Para saber se deu certo, veja o fim do resumo no Início: **"Salvando na nuvem"**, com um quadradinho verde.

### Problemas comuns
- **"E-mail ou senha não conferem"**: o usuário do passo 3 foi criado com outra senha. Em Users, use **Reset password** ou apague e crie de novo.
- **"Esse usuário ainda não foi confirmado"**: faltou marcar Auto Confirm User. Em Users, abra o usuário e confirme.
- **"Não consegui buscar as memórias"**: as tabelas não foram criadas (refaça o passo 1) ou a internet caiu.

### Fotos

**7. Criar o espaço das fotos.** No **SQL Editor**, abra outra **New query**, cole o conteúdo de `supabase/storage.sql` e clique em **Run**.
Isso cria o bucket **privado** `fotos` e libera ver, enviar e apagar fotos só para quem fez login.

Como funciona:
- **Onde adicionar:** no formulário do dia ou do momento ("Adicionar fotos"), ou direto dentro da pasta do dia. Dá para tocar, arrastar ou colar a imagem.
- **Tamanho:** antes de enviar, o site reduz a foto no próprio aparelho (lado maior de até 1600px). Uma foto de celular vira algo em torno de 200 a 400 KB.
- **Privacidade:** nenhuma foto tem link público. Para mostrar, o site pede um link temporário de 1 hora.
- **Organização:** as fotos de cada dia ficam em `dias/<id do dia>/` e as de cada momento em `momentos/<id do momento>/`.
- **Exclusão:** excluir uma foto, um dia ou um momento apaga também os arquivos da nuvem.

Se aparecer "O espaço de fotos ainda não foi criado", falta rodar o passo 7.

## Virar app no celular

- **iPhone:** abra o site no **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**. Se já existia um atalho antigo sem foto, apague o atalho antes e adicione de novo: o iPhone guarda o ícone velho.
- **Android:** no **Chrome**, abra o menu e toque em **Adicionar à tela inicial** ou **Instalar app**.

O ícone fica em `apple-touch-icon.png` (iPhone) e em `assets/icon-*.png` (Android), descritos no `manifest.webmanifest`.

## Avisos no celular

O site avisa:
- quando o outro guarda algo novo (dia, momento, marco, cartinha, sonho, ideia ou fotos). Quem criou não recebe o próprio aviso;
- quando um **Marco** faz aniversário (1 ano, 2 anos…), todo dia às 9h de Brasília;
- quando uma **cartinha trancada** chega ao dia de abrir.

O aviso nunca mostra o texto de uma cartinha, só que ela chegou.

### Configurar uma vez no Supabase

Os valores secretos estão no arquivo **`segredos-supabase.txt`**, que fica só no seu computador e não vai para o GitHub.

1. **Tabela dos avisos:** no **SQL Editor**, cole o conteúdo de `supabase/notifications.sql` e clique em **Run**.
2. **Segredos:** em **Edge Functions → Secrets**, crie três segredos com os nomes e valores do `segredos-supabase.txt`: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `CRON_SECRET`.
3. **Função:** em **Edge Functions**, clique em **Deploy a new function → Via Editor**. Use o nome **`notify`**, cole todo o conteúdo de `supabase/functions/notify/index.ts` e clique em **Deploy**.
4. **Desligar a verificação de JWT:** nos detalhes da função `notify`, desligue **Enforce JWT verification** e salve. A própria função confere o login e o segredo.
5. **Aviso diário:** no **SQL Editor**, cole o bloco `select cron.schedule(...)` do `segredos-supabase.txt` e clique em **Run**.

### Ligar em cada celular

1. **iPhone:** use o site **pela Tela de Início** (passo "Virar app no celular" acima). Precisa de iOS 16.4 ou mais novo. **Android:** pode ser no Chrome mesmo.
2. No **Início**, no cartão **Receber avisos no celular**, escolha de quem é o aparelho (Gabriel ou Naomy) e toque em **Ativar avisos**. Permita quando o celular perguntar.
3. Toque em **Enviar teste**. O aviso deve chegar em alguns segundos.

Se o teste disser que a função ainda não está no Supabase, falta o passo 3 ou o passo 4.

### Outros detalhes
- **Login**: com a nuvem ligada, quem confere a senha é o Supabase. O hash em `js/auth.js` só é usado enquanto `js/config.js` estiver vazio.

## Estrutura

```
index.html        telas de login e do app
css/tokens.css    cores, tipografia, espaços, raios, sombras e movimento
css/app.css       componentes (usa só os tokens)
js/mascot.js      o mascote Coraçãozinho (SVG com humores)
js/config.js      URL e chave pública do Supabase
js/cloud.js       liga o Supabase e envia os dados deste aparelho
js/photos.js      reduz, envia, mostra e apaga fotos (Supabase Storage)
supabase/storage.sql  bucket privado das fotos e regras de acesso
js/store.js       camada de dados (localStorage ou Supabase)
js/auth.js        verificação do login
supabase/schema.sql  tabelas e regras de acesso do banco
js/app.js         telas, formulários e animações
```
