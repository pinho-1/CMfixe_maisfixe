// Melhorias de aspeto, cada uma com o seu interruptor (0 desligada, 1 ligada):
// noite: candeeiros e faróis que iluminam mesmo, mais janelas acesas · tronco: troncos redondos com casca, ligados aos ramos
// chao: fotografias no alcatrão, passeios e terra (nunca nas paredes) · parede: menos excesso de sol e grão fino de cal · ouro: fim de tarde quente com raios de sol
export const VIS = { noite: 0, tronco: 0, chao: 0, parede: 0, ouro: 0, ...(globalThis.__vis || {}) };
