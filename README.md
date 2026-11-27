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
| Momentos | Coleção com categorias e favoritos. Cada momento pode ficar dentro da pasta de um dia. |
| Cartinhas | Envelopes que se abrem com animação. |
| Sonhos | Lista de coisas para viver juntos, com progresso. |
| Ideias | O que ainda falta no site (lista em `js/ideas.js`). Cada um marca o que quer, e o que os dois quiserem sobe para o topo. |

Atalhos de teclado: `←` `→` trocam de seção, `N` cria um item novo na seção aberta e `Esc` fecha janelas.
No celular, também dá para deslizar o dedo para os lados e trocar de seção.

## Onde os dados ficam hoje

Por enquanto os dados ficam **no navegador de cada aparelho** (localStorage).
Ou seja, o que for salvo no seu celular não aparece no computador. Isso muda quando ligarmos o Supabase.

As fotos ainda estão marcadas como "em breve", à espera do Supabase Storage.

## Segurança (importante)

O repositório é **público**. Por isso o e-mail e a senha **não** estão escritos no código: fica guardado só um hash (PBKDF2) deles em `js/auth.js`.

Mesmo assim, num site estático o login funciona como uma porta trancada, não como um cofre.
A proteção de verdade vem com o Supabase:

1. Criar o usuário no **Supabase Auth** com o e-mail e a senha de vocês.
2. Ativar **RLS** (Row Level Security) em todas as tabelas, permitindo acesso só a usuários autenticados.
3. Trocar o login para `supabase.auth.signInWithPassword`.

Assim, mesmo que alguém veja o código, não consegue ler nenhuma memória sem a senha.

## Próximo passo: conectar o Supabase

O código já está preparado em `js/store.js` (`SupabaseAdapter`). A interface não precisa mudar. Os passos (que faremos juntos) são:

1. Criar as tabelas `days`, `moments`, `letters`, `dreams` e `settings` (colunas `id`, `data jsonb`, `updated_at`).
2. Ativar o RLS e as políticas.
3. Criar um bucket no Storage para as fotos.
4. Colocar a URL e a chave **anon** do projeto no site (a chave `service_role` nunca vai para o site).
5. Trocar `Store.useAdapter(Store.SupabaseAdapter(client))`.

## Estrutura

```
index.html        telas de login e do app
css/tokens.css    cores, tipografia, espaços, raios, sombras e movimento
css/app.css       componentes (usa só os tokens)
js/mascot.js      o mascote Coraçãozinho (SVG com humores)
js/store.js       camada de dados (localStorage hoje, Supabase amanhã)
js/auth.js        verificação do login
js/app.js         telas, formulários e animações
```
