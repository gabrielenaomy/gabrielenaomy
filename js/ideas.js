/* =========================================================
   Próximos capítulos — o que ainda falta no site.
   Lista escrita do ponto de vista de quem vai usar (a namorada).
   needs: "supabase" = depende do banco/armazenamento online;
          "site"     = dá para fazer só no site, sem backend.
   ========================================================= */
window.IDEAS = [
  {
    group: "O essencial",
    intro: "Sem isso, o site ainda não é nosso de verdade.",
    items: [
      { id: "fotos", title: "Fotos em cada dia", why: "Um dia sem foto é só metade da lembrança. Quero abrir a pasta e ver a gente.", needs: "supabase" },
      { id: "sync", title: "Ver no meu celular o que você escreveu no seu", why: "Hoje cada aparelho guarda as suas coisas. Quero entrar e encontrar tudo que você salvou.", needs: "supabase" },
      { id: "quem", title: "O site saber quem está usando", why: "Entrar e o site já saber que sou eu, sem eu ter que marcar “quem escreveu” toda vez.", needs: "supabase" },
      { id: "duas-versoes", title: "A minha versão do mesmo dia", why: "Você escreve como foi para você e eu escrevo como foi para mim, na mesma pasta.", needs: "site" },
      { id: "novidades", title: "Novidades desde a última vez que entrei", why: "Quero saber logo de cara se você escreveu um dia novo ou me deixou uma cartinha.", needs: "supabase" },
    ],
  },
  {
    group: "Para matar a saudade",
    intro: "Para os dias em que a gente não se vê.",
    items: [
      { id: "abra-quando", title: "Cartinhas “abra quando…”", why: "Abra quando estiver triste, quando estiver com saudade, quando não conseguir dormir.", needs: "site" },
      { id: "capsula", title: "Cartinha que só abre numa data", why: "Escrever hoje uma carta que só pode ser lida no nosso aniversário de namoro.", needs: "site" },
      { id: "pensando", title: "Botão “pensando em você”", why: "Um toque só, e aparece um coraçãozinho na tela do outro.", needs: "supabase" },
      { id: "motivos", title: "Pote de motivos", why: "Uma lista de coisas que você ama em mim. Eu sacudo o pote e sai uma aleatória.", needs: "site" },
      { id: "audio", title: "Recadinhos de voz", why: "Às vezes eu só quero ouvir a sua voz dizendo boa noite.", needs: "supabase" },
    ],
  },
  {
    group: "Para nunca esquecer as datas",
    intro: "Ninguém aqui esquece aniversário de namoro.",
    items: [
      { id: "datas", title: "Datas especiais com contagem regressiva", why: "Aniversário de namoro, aniversários, mesversário, a próxima viagem: quanto falta para cada um.", needs: "site" },
      { id: "neste-dia", title: "“Neste dia, um ano atrás”", why: "Entrar e ver o que a gente estava fazendo nesse mesmo dia no ano passado.", needs: "site" },
      { id: "calendario", title: "Calendário de coraçõezinhos", why: "Ver o mês inteiro numa grade, com um coraçãozinho em cada dia que a gente registrou.", needs: "feito" },
      { id: "marcos", title: "Marcos da nossa história", why: "Primeiro encontro, primeiro beijo, o pedido de namoro: em destaque na linha do tempo.", needs: "site" },
    ],
  },
  {
    group: "Para o dia a dia",
    intro: "As coisinhas que a gente fala que vai fazer e esquece.",
    items: [
      { id: "listas", title: "Listas: filmes, séries, restaurantes", why: "O que a gente quer assistir junto e os lugares que a gente quer conhecer.", needs: "site" },
      { id: "roleta", title: "Roleta de encontros", why: "Quando ninguém sabe o que fazer hoje, o site sorteia uma ideia para a gente.", needs: "site" },
      { id: "musicas", title: "Nossas músicas", why: "A trilha sonora do casal, com a música de cada momento importante.", needs: "site" },
      { id: "mapa", title: "Mapa dos nossos lugares", why: "Um mapa com um coraçãozinho em cada lugar onde a gente já esteve junto.", needs: "site" },
      { id: "dicionario", title: "Dicionário do casal", why: "Os apelidos e as piadas internas que só a gente entende.", needs: "site" },
      { id: "busca", title: "Buscar nas memórias", why: "Digitar “praia” e achar todos os dias e momentos em que a gente foi para a praia.", needs: "site" },
    ],
  },
  {
    group: "Para guardar para sempre",
    intro: "Para quando a gente quiser segurar isso nas mãos.",
    items: [
      { id: "retrospectiva", title: "Retrospectiva do ano", why: "No fim do ano, um resumo: quantos dias, o momento favorito, o humor mais comum.", needs: "site" },
      { id: "livro", title: "Virar um livro para imprimir", why: "Exportar o ano inteiro num PDF bonito para imprimir e dar de presente.", needs: "site" },
      { id: "app", title: "Ícone no celular, como um app", why: "Abrir o site direto da tela inicial, com o coraçãozinho de ícone.", needs: "site" },
      { id: "escuro", title: "Modo escuro", why: "Para ler as cartinhas na cama sem a tela me cegar.", needs: "site" },
      { id: "backup", title: "Cópia de segurança", why: "Ter certeza de que nenhuma memória se perde, nem se o celular quebrar.", needs: "supabase" },
    ],
  },
];
