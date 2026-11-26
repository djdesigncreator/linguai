/* Nikayia — configuração.
   Quando a app é servida pelo servidor Nikayia, este ficheiro é substituído automaticamente
   e a app fica ligada (LIVE). Aberto directamente do disco, mostra dados de exemplo. */
window.NK = window.NK || {};
NK.config = {
  API_URL: '',      // só preencher se a app estiver alojada num endereço diferente do servidor
  LIVE: false,
  CURRENCY: 'MZN'
};
NK.config.DEMO = !NK.config.LIVE && !NK.config.API_URL;
