// Estacionamento Parada 10 · conexão com o Supabase (schema isolado parada10)
// A chave "publishable" é pública por natureza: o banco só atende duas funções, e a da equipe exige sessão.
export const URL_API = location.hostname === 'localhost' ? '' : 'https://ekhfnkwmphktbjqxlfub.supabase.co';
export const CHAVE = 'sb_publishable_UuG41Vu63-gS5EwveYtAGQ_S7TZZpeA';
// Liga o botão "Esqueci minha senha". Só fica true com o endereço do app liberado em Authentication > URL Configuration.
export const EMAIL_PRONTO = false;
