import { BpaIndicadorDestino } from "./enums";
import {
  BpaEstabelecimento,
  BpaItemConsolidado,
  BpaItemIndividualizado,
} from "./bpa.types";

export const MOCK_ESTABELECIMENTO_TFD: BpaEstabelecimento = {
  cnes: "2345678",
  nomeEstabelecimento: "SECRETARIA MUNICIPAL DE SAUDE - SETOR TFD",
  uf: "PB",
  municipio: "MARIZOPOLIS",
  codigoIbgeMunicipio: "250915",
  orgaoResponsavel: "SEC MUN DE SAUDE MARIZOPOLIS",
  siglaOrgao: "SMSMPB",
  cnpj: "01612345000189",
  orgaoDestino: "SECRETARIA DE ESTADO DA SAUDE DA PARAIBA",
  indicadorDestino: BpaIndicadorDestino.ESTADUAL,
};

export const AVISO_DADOS_MOCKADOS =
  "Dados simulados (mock) para validação do layout oficial BPA/DATASUS enquanto os campos definitivos são alinhados com o cliente.";

interface BaseProcedimentoMock {
  procedimento: string;
  descricaoProcedimento: string;
  cbo: string;
  descricaoCbo: string;
  idade: string;
  quantidadeBase: number;
  valorUnitario: number;
}

const PROCEDIMENTOS_CONSOLIDADOS_BASE: BaseProcedimentoMock[] = [
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "028",
    quantidadeBase: 18,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "042",
    quantidadeBase: 24,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "056",
    quantidadeBase: 32,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "064",
    quantidadeBase: 40,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "071",
    quantidadeBase: 28,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010109",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Acompanhante por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "031",
    quantidadeBase: 16,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010109",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Acompanhante por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "045",
    quantidadeBase: 22,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010109",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Acompanhante por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "052",
    quantidadeBase: 14,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010010",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação/Pernoite de Paciente",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "039",
    quantidadeBase: 12,
    valorUnitario: 24.75,
  },
  {
    procedimento: "0803010010",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação/Pernoite de Paciente",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "061",
    quantidadeBase: 15,
    valorUnitario: 24.75,
  },
  {
    procedimento: "0803010028",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Paciente sem Pernoite",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "034",
    quantidadeBase: 26,
    valorUnitario: 8.4,
  },
  {
    procedimento: "0803010028",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Paciente sem Pernoite",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "058",
    quantidadeBase: 30,
    valorUnitario: 8.4,
  },
  {
    procedimento: "0803010028",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Paciente sem Pernoite",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "067",
    quantidadeBase: 19,
    valorUnitario: 8.4,
  },
  {
    procedimento: "0803010044",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação/Pernoite de Acompanhante",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "037",
    quantidadeBase: 10,
    valorUnitario: 24.75,
  },
  {
    procedimento: "0803010052",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Acompanhante sem Pernoite",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "041",
    quantidadeBase: 20,
    valorUnitario: 8.4,
  },
  {
    procedimento: "0803010052",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Acompanhante sem Pernoite",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "049",
    quantidadeBase: 17,
    valorUnitario: 8.4,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "411010",
    descricaoCbo: "Assistente Administrativo - TFD",
    idade: "009",
    quantidadeBase: 12,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010109",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Acompanhante por Transporte Terrestre (cada 50 km)",
    cbo: "411010",
    descricaoCbo: "Assistente Administrativo - TFD",
    idade: "033",
    quantidadeBase: 12,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "411010",
    descricaoCbo: "Assistente Administrativo - TFD",
    idade: "075",
    quantidadeBase: 22,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010028",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Paciente sem Pernoite",
    cbo: "411010",
    descricaoCbo: "Assistente Administrativo - TFD",
    idade: "075",
    quantidadeBase: 11,
    valorUnitario: 8.4,
  },
  {
    procedimento: "0803010125",
    descricaoProcedimento:
      "Unidade de Remuneração p/ Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
    cbo: "515105",
    descricaoCbo: "Agente Comunitário de Saúde / Regulação TFD",
    idade: "019",
    quantidadeBase: 8,
    valorUnitario: 4.95,
  },
  {
    procedimento: "0803010052",
    descricaoProcedimento:
      "Ajuda de Custo para Alimentação de Acompanhante sem Pernoite",
    cbo: "251605",
    descricaoCbo: "Assistente Social",
    idade: "029",
    quantidadeBase: 9,
    valorUnitario: 8.4,
  },
];

export function gerarItensConsolidadosMock(
  competencia: string,
): Omit<BpaItemConsolidado, "sequencia">[] {
  const mes = Number(competencia.slice(4, 6)) || 1;
  // Pequena variação determinística por mês para a prévia reagir à troca de competência
  const fator = (mes % 4) - 1;

  return PROCEDIMENTOS_CONSOLIDADOS_BASE.map((item, idx) => ({
    procedimento: item.procedimento,
    descricaoProcedimento: item.descricaoProcedimento,
    cbo: item.cbo,
    descricaoCbo: item.descricaoCbo,
    idade: item.idade,
    quantidade: Math.max(1, item.quantidadeBase + ((idx + mes) % 3) + fator),
    valorUnitario: item.valorUnitario,
  }));
}

export function gerarItensIndividualizadosMock(
  competencia: string,
): Omit<BpaItemIndividualizado, "sequencia">[] {
  const ano = competencia.slice(0, 4);
  const mes = competencia.slice(4, 6);

  const pacientes: Array<{
    nome: string;
    cns: string;
    sexo: "M" | "F";
    nascimento: string;
    idade: string;
    cid: string;
    procedimento: string;
    descricao: string;
    qtd: number;
    valor: number;
    destino: string;
    dia: string;
  }> = [
    {
      nome: "MARIA DAS GRACAS SILVA",
      cns: "898001234567890",
      sexo: "F",
      nascimento: "19680514",
      idade: "058",
      cid: "C509",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 18,
      valor: 4.95,
      destino: "JOAO PESSOA - PB",
      dia: "03",
    },
    {
      nome: "ANA PAULA SILVA FERREIRA",
      cns: "704501987654321",
      sexo: "F",
      nascimento: "19910822",
      idade: "035",
      cid: "C509",
      procedimento: "0803010109",
      descricao: "Deslocamento de Acompanhante por Transporte Terrestre (cada 50 km)",
      qtd: 18,
      valor: 4.95,
      destino: "JOAO PESSOA - PB",
      dia: "03",
    },
    {
      nome: "JOSE ANTONIO DE OLIVEIRA",
      cns: "898004567891234",
      sexo: "M",
      nascimento: "19591103",
      idade: "067",
      cid: "N180",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 12,
      valor: 4.95,
      destino: "CAJAZEIRAS - PB",
      dia: "05",
    },
    {
      nome: "JOSE ANTONIO DE OLIVEIRA",
      cns: "898004567891234",
      sexo: "M",
      nascimento: "19591103",
      idade: "067",
      cid: "N180",
      procedimento: "0803010028",
      descricao: "Ajuda de Custo para Alimentação de Paciente sem Pernoite",
      qtd: 4,
      valor: 8.4,
      destino: "CAJAZEIRAS - PB",
      dia: "05",
    },
    {
      nome: "FRANCISCA PEREIRA LIMA",
      cns: "702109876543210",
      sexo: "F",
      nascimento: "19740219",
      idade: "052",
      cid: "I10",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 10,
      valor: 4.95,
      destino: "CAMPINA GRANDE - PB",
      dia: "09",
    },
    {
      nome: "PEDRO LUCAS MENDES",
      cns: "898007654321098",
      sexo: "M",
      nascimento: "20170611",
      idade: "009",
      cid: "Q210",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 18,
      valor: 4.95,
      destino: "JOAO PESSOA - PB",
      dia: "12",
    },
    {
      nome: "CARLA MENDES DOS SANTOS",
      cns: "708901234560987",
      sexo: "F",
      nascimento: "19930408",
      idade: "033",
      cid: "Q210",
      procedimento: "0803010109",
      descricao: "Deslocamento de Acompanhante por Transporte Terrestre (cada 50 km)",
      qtd: 18,
      valor: 4.95,
      destino: "JOAO PESSOA - PB",
      dia: "12",
    },
    {
      nome: "PEDRO LUCAS MENDES",
      cns: "898007654321098",
      sexo: "M",
      nascimento: "20170611",
      idade: "009",
      cid: "Q210",
      procedimento: "0803010010",
      descricao: "Ajuda de Custo para Alimentação/Pernoite de Paciente",
      qtd: 2,
      valor: 24.75,
      destino: "JOAO PESSOA - PB",
      dia: "12",
    },
    {
      nome: "CARLA MENDES DOS SANTOS",
      cns: "708901234560987",
      sexo: "F",
      nascimento: "19930408",
      idade: "033",
      cid: "Q210",
      procedimento: "0803010044",
      descricao: "Ajuda de Custo para Alimentação/Pernoite de Acompanhante",
      qtd: 2,
      valor: 24.75,
      destino: "JOAO PESSOA - PB",
      dia: "12",
    },
    {
      nome: "ANTONIO CARLOS NOGUEIRA",
      cns: "898003216549870",
      sexo: "M",
      nascimento: "19510925",
      idade: "075",
      cid: "H259",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 8,
      valor: 4.95,
      destino: "PATOS - PB",
      dia: "16",
    },
    {
      nome: "LUZIA BEZERRA DE SOUZA",
      cns: "701205432198765",
      sexo: "F",
      nascimento: "19820730",
      idade: "044",
      cid: "E119",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 14,
      valor: 4.95,
      destino: "CAMPINA GRANDE - PB",
      dia: "19",
    },
    {
      nome: "RAIMUNDO NONATO COSTA",
      cns: "898006789123456",
      sexo: "M",
      nascimento: "19621210",
      idade: "064",
      cid: "C61",
      procedimento: "0803010125",
      descricao: "Deslocamento de Paciente por Transporte Terrestre (cada 50 km)",
      qtd: 18,
      valor: 4.95,
      destino: "JOAO PESSOA - PB",
      dia: "22",
    },
  ];

  return pacientes.map((p) => ({
    procedimento: p.procedimento,
    descricaoProcedimento: p.descricao,
    cbo: "251605",
    descricaoCbo: "Assistente Social - Regulação TFD",
    idade: p.idade,
    quantidade: p.qtd,
    valorUnitario: p.valor,
    cnsProfissional: "700001234567891",
    dataAtendimento: `${ano}${mes}${p.dia}`,
    cnsPaciente: p.cns,
    nomePaciente: p.nome,
    sexo: p.sexo,
    dataNascimento: p.nascimento,
    codigoIbgeResidencia: MOCK_ESTABELECIMENTO_TFD.codigoIbgeMunicipio,
    racaCor: "03",
    cid: p.cid,
    caraterAtendimento: "01",
    cep: "58819000",
    municipioDestino: p.destino,
  }));
}
