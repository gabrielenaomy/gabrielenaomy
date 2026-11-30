/* =========================================================
   Configuração do Supabase.
   Cole aqui a "Project URL" e a chave pública (anon / publishable)
   do seu projeto: Supabase → Project Settings → API Keys.

   Esses dois valores podem ficar no código, mesmo num repositório
   público: eles não dão acesso a nada sozinhos, porque o banco só
   responde para quem faz login (regras do supabase/schema.sql).

   NUNCA cole aqui a chave "service_role" / "secret".
   Enquanto os campos estiverem vazios, o site continua salvando
   só neste aparelho, como antes.
   ========================================================= */
window.GN_CONFIG = {
  supabaseUrl: "https://kaxbzjumpsuoeufwuuzo.supabase.co",
  supabaseAnonKey: "sb_publishable_L4liu5oG5RnOcqfTiNRYlQ_Je6bKCSL",
  // Chave PÚBLICA dos avisos no celular (Web Push). A privada fica só nos
  // segredos do Supabase, nunca aqui.
  vapidPublicKey: "BBJ-V7_YfP-hvOmfserKMIN6qEmbqinkbvoWFezlJJOXpu4QPFYMCd7yuKjZh5IOL7Xi9CiPP5tOCUd483lWIU4",
};
