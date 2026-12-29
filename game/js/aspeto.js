// Melhorias de aspeto, cada uma com o seu interruptor (0 desligada, 1 ligada). Cada qualidade gráfica decide depois o que aguenta (LIGA, em grafico.js):
// noite: candeeiros e faróis que iluminam mesmo, mais janelas acesas · tronco: troncos redondos com casca, ligados aos ramos
// chao: fotografias no alcatrão, passeios e terra (nunca nas paredes) · parede: menos excesso de sol e grão fino de cal · ouro: fim de tarde quente com raios de sol
export const VIS = { noite: 1, tronco: 1, chao: 1, parede: 1, ouro: 1, ...(globalThis.__vis || {}) };
