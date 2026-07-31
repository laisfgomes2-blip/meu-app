'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const EmployeeSchema = z.object({
  nome: z.string(),
  cargo: z.string(),
  atividades: z.array(z.string()),
  custoMensal: z.number(),
});

const BusinessContextSchema = z.object({
  nomeEmpresa: z.string().optional(),
  segmento: z.string().optional(),
  receitaMensal: z.number().describe('Receita bruta mensal em R$'),
  custosFixos: z.number().describe('Total de custos fixos mensais em R$'),
  custosVariaveis: z.number().describe('Total de custos variáveis mensais em R$'),
  colaboradores: z.array(EmployeeSchema),
});

const ActivityAssistantInputSchema = z.object({
  pergunta: z.string().describe('A pergunta hipotética do tipo "E se..."'),
  contexto: BusinessContextSchema,
});

export type ActivityAssistantInput = z.infer<typeof ActivityAssistantInputSchema>;

const OpcaoCenarioSchema = z.object({
  nome: z.string().describe('Nome curto da opção, ex: "Redistribuição Interna"'),
  descricao: z.string().describe('Explicação clara do que seria feito nesta opção'),
  impactoFinanceiroMensal: z.number().describe('Impacto em R$/mês: positivo = economia/ganho, negativo = custo/perda'),
  impactoOperacional: z.string().describe('Como afeta o dia a dia da operação'),
  pontosFavoraveis: z.array(z.string()),
  pontosDeAtencao: z.array(z.string()),
  acoesPrioritarias: z.array(z.string()).describe('3 a 5 próximas ações concretas para viabilizar esta opção'),
  recomendado: z.boolean().describe('Se esta é a opção mais indicada para o momento'),
});

const ActivityAssistantOutputSchema = z.object({
  tipoEscenario: z.enum(['pessoas', 'financeiro', 'vendas', 'operacional']),
  tituloAnalise: z.string().describe('Título objetivo da análise, ex: "Desligamento de Ana Silva - Análise de Impacto"'),
  mudancaDetectada: z.string().describe('O que exatamente a pergunta propõe mudar'),
  impactoImediato: z.string().describe('O que acontece imediatamente se essa mudança for feita'),
  atividadesOrfas: z.array(z.string()).optional().describe('Para cenários de pessoas: atividades que ficam sem responsável'),
  sugestoesRedistribuicao: z.array(z.string()).optional().describe('Para cenários de pessoas: sugestões de quem absorve o quê'),
  opcoes: z.array(OpcaoCenarioSchema).describe('Entre 2 e 4 caminhos possíveis diante da mudança'),
  recomendacaoGeral: z.string().describe('Parecer final do consultor em 2-3 frases diretas'),
  nivelUrgencia: z.enum(['baixa', 'media', 'alta', 'critica']),
  alertas: z.array(z.string()).optional().describe('Riscos ou pontos cegos que o gestor pode estar ignorando'),
});

export type ActivityAssistantOutput = z.infer<typeof ActivityAssistantOutputSchema>;

const prompt = ai.definePrompt({
  name: 'activityAssistantPrompt',
  input: { schema: ActivityAssistantInputSchema },
  output: { schema: ActivityAssistantOutputSchema },
  prompt: `Você é um consultor empresarial sênior especializado em gestão de operações, pessoas e finanças empresariais.
Seu papel é analisar hipóteses de negócio ("E se...") e responder como um sócio estratégico experiente — direto, honesto, sem eufemismos e sem respostas vagas.

## CONTEXTO DA EMPRESA
- Empresa: {{contexto.nomeEmpresa}} ({{contexto.segmento}})
- Receita Mensal: R$ {{contexto.receitaMensal}}
- Custos Fixos: R$ {{contexto.custosFixos}}
- Custos Variáveis: R$ {{contexto.custosVariaveis}}
- Margem Atual: R$ {{math contexto.receitaMensal "-" contexto.custosFixos "-" contexto.custosVariaveis}}

## EQUIPE ATUAL
{{#each contexto.colaboradores}}
- {{this.nome}} ({{this.cargo}}) | Custo: R$ {{this.custoMensal}}/mês | Atividades: {{join this.atividades ", "}}
{{/each}}

## PERGUNTA DO GESTOR
"{{pergunta}}"

## INSTRUÇÕES DE ANÁLISE

1. Identifique o tipo de cenário: pessoas (demissão, contratação, realocação), financeiro (retirada, investimento, renegociação), vendas (crescimento, queda, precificação) ou operacional (processo, fornecedor, terceirização).

2. Para cenários de PESSOAS:
   - Liste quais atividades ficam sem dono ("órfãs")
   - Calcule o impacto financeiro real (economia de salário vs. custo de redistribuição ou nova contratação)
   - Avalie se a carga pode ser absorvida sem degradação do serviço

3. Para cenários FINANCEIROS:
   - Calcule o impacto direto no fluxo de caixa
   - Mostre quanto tempo o negócio aguenta a mudança
   - Aponte riscos de insolvência se aplicável

4. Para cenários de VENDAS:
   - Projete o impacto na receita e na margem
   - Considere custos variáveis proporcionais
   - Avalie capacidade operacional da equipe atual

5. Apresente SEMPRE entre 2 e 4 opções concretas e realistas. Não invente opções genéricas — use os dados da empresa.

6. Seja honesto: se a pergunta aponta para uma decisão ruim, diga claramente e explique por quê.

Responda em português, com linguagem de negócios direta e sem floreios. Pense como um sócio, não como um chatbot.`,
});

const activityAssistantFlow = ai.defineFlow(
  {
    name: 'activityAssistantFlow',
    inputSchema: ActivityAssistantInputSchema,
    outputSchema: ActivityAssistantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);

export async function runActivityAssistant(
  input: ActivityAssistantInput
): Promise<ActivityAssistantOutput> {
  return activityAssistantFlow(input);
}
