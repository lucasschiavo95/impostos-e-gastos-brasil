// O arquivo do orçamento traz o nome dos programas em maiúsculas e sem acento.
// Aqui fica a forma certa de cada palavra que aparece nesses nomes, de 2014 para cá. "ção" e "ções" saem da regra, em util.js.
export const ACENTOS = `
abrangência aço açúcar adesão aérea aéreo aéreos aeródromo aeródromos aeronáutica aeronáutico aeronáuticos aeroportuária agência agências agrária
agrário agrários agrícola agroindústria agronegócio agropecuária agropecuário agropecuários água águas álcool aliança amazônica amazônicos âmbito
análise análises antártica antiaérea aperfeiçoamento aquaviária aquaviário aquícolas área áreas armazéns arquivístico artesãos assistência astrofísica
atlântica atlântico atômica autônomos auxílio auxílios básica básicas básico básicos beneficiárias beneficiários benefício benefícios biocombustíveis
bioindústria biológica biológicos biomédicas bônus botânica botânico caça café câmara caminhões câncer caráter carbonífera cartão cenário centenário
cibernética cibersegurança cidadão ciência ciências científica científicas científico científicos cinturão cirúrgico cívico climáticas climáticos
climatológicas climatológico clínica cobrança colégio colégios colônia combustíveis combustível comércio comissão comissões comitê competência
competências comunitários concessão concessionária concessões conclusão concorrência conferência conferências consequências consórcios contábil
contingência contínua contraídas controvérsias convênio convergência conversão coronavírus crédito créditos criança crianças crítico críticos decisão
decisões decorrência deficiência demográfico depósito diagnóstico diagnósticos diálogo didáticos difusão diplomática distância dívida dívidas doença
doenças domésticos domínio ecológica econômica econômicas econômico edifício eficiência elétrica elétrico eletrônica eletrônico emergência emergências
emissão emissões empréstimo empréstimos energética energético ênfase erosão erosões escritório espaço espaços espécies específica específicas
específicos espeleológico estádio estatística estatísticas estatísticos estímulo estratégia estratégias estratégica estratégicas estratégico
estratégicos ética excelência exercício exército exigência expansão extensão extraordinário extraordinários fábrica família famílias farmacêutica
farmácia fármacos férrea ferroviária ferroviárias ferroviário ferroviários fiança física físicas fitoterápicos força forças fundiária fusão galpão gás
genético genéticos genômica geociências geocientífica geocientíficos geoestacionário geográfico geoinformação geológica geológico geológicos
geotécnicos gestão governança helicópteros hematológicas hidrelétrica hídrica hídricas hídricos hidrogeológicos hidrográficas hidrológicos
hidrometeorológica hidroviárias hidroviários história históricas histórico honorários humanitária humanitário ilícito imobiliário imóveis imóvel
importância imunobiológicos imunodeficiência incêndios inclusão indenizatórias índice indígena indígenas índio índios indivíduos indústria indústrias
infância início insegurança inteligência inventariança inventário juízo jurídica jurídicas justiça laboratório lançamento leilões língua litorânea
litorâneos logística logístico logísticos lotérica marítima marítimo marítimos máxima média médias médica médicas médico médicos médio médios
meteorológicas meteorológico metroferroviário migratórias migratório minérios ministério ministérios missão míssil missões mobiliária mobiliários
monetária móvel mudança mudanças multipropósito município municípios mutuários não náutica navegáveis necessárias negócios níveis núcleo obrigatório
obrigatórios observatório oceânica oceanográfico odontológica óleo olímpico oncológicos ônibus orçamentária orçamento orgânica orgânico orgânicos órgão
órgãos originárias óxidos ozônio país países pântano paraíso paralímpico paraolímpico pátio patrimônio patrocínio pecuniários pedagógicos pelotões
penitenciária penitenciário pensões perícia perímetro permanência petróleo polícia polícias política políticas políticos portuária portuárias portuário
portuários poupança praça pós precários precatórios precisão preço preços prêmio preparatória presidência previdência previdenciária previdenciárias
previdenciário previdenciários previsão primária príncipe prioritárias prognósticos prontidão próprios propulsão provisão provisória psiquiátricas
pública públicas público públicos químicas químicos radiodifusão radiofármacos radiológica razão recicláveis reembolsável referência reforço região
regiões regulatória regulatório remissão renovável repressão república reservatórios residência resíduos retornáveis reversão revisão ribeirão rococó
rodoviária rodoviárias rodoviário rodoviários salário são sanitária sanitárias sanitário satélite saudável saúde segurança semiárido sensíveis sentença
sentenças sertão serviço serviços síncrotron síndrome socioeconômica solidária sólidos subsídio substâncias superintendência supervisão sustentáveis
sustentável tarifário tático táxi técnica técnicas técnico tecnológica tecnológicas tecnológico tecnológicos telescópios telessaúde temporária
temporário território territórios título tráfego tráfico transferência transferências trânsito transmissão transmissíveis transparência três tributária
tributárias tributários turística turísticas turísticos união única único universitários urânio urgências usuários veículos viária vigilância violência
vírus vitalícia vítimas voluntária
`;
// Lugares, órgãos e siglas, que não podem ficar em minúsculas
export const NOMES = `
União Brasil Nordeste Roraima Amazônia Maranhão Paraíba Piauí Ceará Paraná Goiás Amazonas Bahia Pernambuco Sergipe Alagoas Tocantins Rondônia Amapá
Belém Maceió Santarém Itaipu Mercosul Eletrobras Embrapa Infraero Fiocruz Pronaf Proagro Proex Pronampe Pasep Fundeb Fundef Pronasci América África
Sirius INSS SUS STF PIS BPC RMV BNDES FGTS FPM FPE FGI FGO FGHAB FGCE FCBF FCVS FNO FDNE FDA FIES PNAE PEAC FDIRS ONU MRE CGIBS AGF AGSUS ADCT CBS ICMS
IPI IOF ITR CIDE PAC DNIT EC
`;
// Nomes de mais de uma palavra e a crase que o arquivo também não traz
export const TRECHOS = [
  [/distrito federal/g, 'Distrito Federal'], [/bolsa família/g, 'Bolsa Família'], [/minha casa, minha vida/g, 'Minha Casa, Minha Vida'],
  [/centro-oeste/g, 'Centro-Oeste'], [/(região|calha) norte/g, '$1 Norte'], [/calha Norte/g, 'Calha Norte'], [/farmácia popular/g, 'Farmácia Popular'],
  [/plano Brasil soberano/g, 'Plano Brasil Soberano'], [/nações unidas/g, 'Nações Unidas'], [/programa desenrola/g, 'programa Desenrola'],
  [/caminho da escola/g, 'Caminho da Escola'], [/residencial - far\b/g, 'residencial - FAR'], [/projeto fx-/g, 'projeto FX-'],
  [/(atenção|primária|atenção primária) a saúde/g, '$1 à saúde'], [/\ba (gestão|organização) (do|das|da|dos) /g, 'à $1 $2 '], [/para à /g, 'para a '],
  [/renda as famílias/g, 'renda às famílias'], [/financiamento as exportações/g, 'financiamento às exportações'], [/apoio as microempresas/g, 'apoio às microempresas'],
  [/produtores e as cooperativas/g, 'produtores e às cooperativas'], [/\ba (pessoa (idosa|com deficiência))/g, 'à $1'], [/crédito a exportação/g, 'crédito à exportação'],
];
