const baseProducts = [
  {
    "id": "demo-1",
    "name": "Camiseta masculina de algodão",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-2",
    "name": "Camisa de linho",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-3",
    "name": "Bermuda de sarja",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-4",
    "name": "Short de praia",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-5",
    "name": "Regata",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-6",
    "name": "Vestido leve",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-7",
    "name": "Saia midi",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-8",
    "name": "Sandália",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-9",
    "name": "Chinelo",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-10",
    "name": "Chapéu de praia",
    "description": "Moda verão; verão praia calor roupas leves; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-11",
    "name": "Camisa social",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-12",
    "name": "Calça chino",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-13",
    "name": "Blazer",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-14",
    "name": "Sapato social",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-15",
    "name": "Cinto",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-16",
    "name": "Blusa social",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-17",
    "name": "Calça alfaiataria",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-18",
    "name": "Mocassim",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-19",
    "name": "Pasta executiva",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-20",
    "name": "Gravata",
    "description": "Moda trabalho; trabalho escritório social profissional; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-21",
    "name": "Tênis de corrida",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-22",
    "name": "Camiseta esportiva",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-23",
    "name": "Short esportivo",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-24",
    "name": "Legging",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-25",
    "name": "Top esportivo",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-26",
    "name": "Garrafa térmica",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-27",
    "name": "Mochila esportiva",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-28",
    "name": "Tapete yoga",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-29",
    "name": "Elástico treino",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-30",
    "name": "Meia esportiva",
    "description": "Esportes; academia corrida treino fitness; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-31",
    "name": "Casaco",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-32",
    "name": "Moletom",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-33",
    "name": "Jaqueta",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-34",
    "name": "Suéter",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-35",
    "name": "Cachecol",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-36",
    "name": "Luva",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-37",
    "name": "Gorro",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-38",
    "name": "Bota",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-39",
    "name": "Calça térmica",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-40",
    "name": "Cardigã",
    "description": "Inverno; frio inverno agasalho; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-41",
    "name": "Fone Bluetooth",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-42",
    "name": "Mouse",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-43",
    "name": "Teclado",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-44",
    "name": "Webcam",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-45",
    "name": "Monitor",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-46",
    "name": "Carregador",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-47",
    "name": "Cabo USB",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-48",
    "name": "Caixa de som",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-49",
    "name": "Suporte notebook",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-50",
    "name": "Hub USB",
    "description": "Tecnologia; tecnologia eletrônico computador; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-51",
    "name": "Almofada",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-52",
    "name": "Luminária",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-53",
    "name": "Vaso decorativo",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-54",
    "name": "Cortina",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-55",
    "name": "Tapete",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-56",
    "name": "Caneca",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-57",
    "name": "Jogo de pratos",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-58",
    "name": "Organizador",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-59",
    "name": "Panela",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-60",
    "name": "Toalha",
    "description": "Casa; casa decoração sala cozinha; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-61",
    "name": "Vaso de plantas",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-62",
    "name": "Regador",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-63",
    "name": "Pá jardinagem",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-64",
    "name": "Tesoura poda",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-65",
    "name": "Substrato",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-66",
    "name": "Sementes",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-67",
    "name": "Mangueira",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-68",
    "name": "Pulverizador",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-69",
    "name": "Suporte vasos",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-70",
    "name": "Luvas jardim",
    "description": "Jardim; jardim plantas jardinagem; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-71",
    "name": "Mala pequena",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-72",
    "name": "Mochila viagem",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-73",
    "name": "Necessaire",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-74",
    "name": "Almofada pescoço",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-75",
    "name": "Porta passaporte",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-76",
    "name": "Organizador mala",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-77",
    "name": "Etiqueta bagagem",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-78",
    "name": "Adaptador tomada",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-79",
    "name": "Bolsa viagem",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-80",
    "name": "Cadeado mala",
    "description": "Viagem; viagem turismo bagagem; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-81",
    "name": "Caderno",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-82",
    "name": "Caneta",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-83",
    "name": "Estojo",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-84",
    "name": "Agenda",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-85",
    "name": "Lápis",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-86",
    "name": "Marcador",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-87",
    "name": "Pasta documentos",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-88",
    "name": "Régua",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-89",
    "name": "Bloco notas",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-90",
    "name": "Planner",
    "description": "Papelaria; estudo escola papelaria; produto fictício",
    "price": 199,
    "stock": 0
  },
  {
    "id": "demo-91",
    "name": "Quebra-cabeça",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 99,
    "stock": 10
  },
  {
    "id": "demo-92",
    "name": "Jogo tabuleiro",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 129,
    "stock": 11
  },
  {
    "id": "demo-93",
    "name": "Livro aventura",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 89,
    "stock": 12
  },
  {
    "id": "demo-94",
    "name": "Kit pintura",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 69,
    "stock": 13
  },
  {
    "id": "demo-95",
    "name": "Baralho",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 49,
    "stock": 14
  },
  {
    "id": "demo-96",
    "name": "Bola recreativa",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 149,
    "stock": 15
  },
  {
    "id": "demo-97",
    "name": "Câmera instantânea",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 179,
    "stock": 16
  },
  {
    "id": "demo-98",
    "name": "Kit desenho",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 59,
    "stock": 17
  },
  {
    "id": "demo-99",
    "name": "Dominó",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 39,
    "stock": 18
  },
  {
    "id": "demo-100",
    "name": "Binóculo",
    "description": "Lazer; lazer jogos leitura hobby; produto fictício",
    "price": 199,
    "stock": 0
  }
];

const jeans = ["slim azul","reta azul escuro","wide leg","skinny preta","relaxed azul"].map((style,i)=>({id:"jeans-"+i,name:"Calça jeans "+style,description:"Denim; moda casual; produto fictício",price:129.9+i*10,stock:12+i}));
// Explicit merchandising metadata for synthetic products, never inferred about people.
const menswear = new Set(['demo-1','demo-2','demo-3','demo-4','demo-5','demo-11','demo-12','demo-13','demo-17']);
const variants=["clássico","premium","compacto","essencial","especial"];
export const demoProducts = [...baseProducts.slice(0,95),...jeans].map(p=>menswear.has(p.id) || p.id.startsWith("jeans-") ? {...p,description:p.description+"; roupa roupas vestuario masculino masculina"} : p).flatMap(p=>variants.map((v,i)=>({...p,id:p.id+"-"+i,name:p.name+" — "+v,price:Math.round((p.price+i*10)*100)/100,stock:p.stock===0?0:p.stock+i})));
