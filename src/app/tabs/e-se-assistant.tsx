"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Loader2,
  Sparkles,
  Users,
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Building2,
  UserMinus,
  Banknote,
  BarChart3,
  Wrench,
  Plus,
  Trash2,
} from "lucide-react";
import {
  runActivityAssistant,
  ActivityAssistantOutput,
} from "@/ai/flows/activity-assistant";
import { useToast } from "@/hooks/use-toast";

interface Employee {
  id: string;
  nome: string;
  cargo: string;
  atividades: string;
  custoMensal: number;
}

interface BusinessContext {
  nomeEmpresa: string;
  segmento: string;
  receitaMensal: number;
  custosFixos: number;
  custosVariaveis: number;
  colaboradores: Employee[];
}

const DEFAULT_CONTEXT: BusinessContext = {
  nomeEmpresa: "Minha Empresa",
  segmento: "Serviços",
  receitaMensal: 50000,
  custosFixos: 20000,
  custosVariaveis: 10000,
  colaboradores: [
    {
      id: "e1",
      nome: "Ana Silva",
      cargo: "Assistente Administrativo",
      atividades:
        "Atendimento ao cliente, Emissão de notas fiscais, Controle de agenda, Gestão de e-mails",
      custoMensal: 3500,
    },
    {
      id: "e2",
      nome: "Carlos Souza",
      cargo: "Vendedor",
      atividades:
        "Prospecção de clientes, Follow-up de propostas, Fechamento de contratos, Pós-venda",
      custoMensal: 4200,
    },
    {
      id: "e3",
      nome: "Maria Costa",
      cargo: "Financeiro",
      atividades:
        "Contas a pagar, Contas a receber, Conciliação bancária, Relatórios financeiros",
      custoMensal: 4000,
    },
  ],
};

const QUICK_SCENARIOS = [
  {
    icon: <UserMinus className="h-3.5 w-3.5" />,
    label: "Demitir colaborador",
    template: "E se eu demitir ",
  },
  {
    icon: <Banknote className="h-3.5 w-3.5" />,
    label: "Fazer retirada",
    template: "E se eu fizer uma retirada de R$ ",
  },
  {
    icon: <TrendingUp className="h-3.5 w-3.5" />,
    label: "Vender mais",
    template: "E se eu vender 20% a mais por mês?",
  },
  {
    icon: <TrendingDown className="h-3.5 w-3.5" />,
    label: "Queda nas vendas",
    template: "E se minha receita cair 30%?",
  },
  {
    icon: <Users className="h-3.5 w-3.5" />,
    label: "Contratar",
    template: "E se eu contratar mais um ",
  },
  {
    icon: <Wrench className="h-3.5 w-3.5" />,
    label: "Terceirizar",
    template: "E se eu terceirizar ",
  },
];

const URGENCY_CONFIG = {
  baixa: {
    label: "Urgência Baixa",
    color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  },
  media: {
    label: "Urgência Média",
    color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  },
  alta: {
    label: "Urgência Alta",
    color: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  },
  critica: {
    label: "Urgência Crítica",
    color: "bg-red-500/20 text-red-400 border-red-500/30",
  },
};

const TIPO_CONFIG = {
  pessoas: { icon: <Users className="h-4 w-4" />, label: "Pessoas & RH" },
  financeiro: {
    icon: <DollarSign className="h-4 w-4" />,
    label: "Financeiro",
  },
  vendas: { icon: <BarChart3 className="h-4 w-4" />, label: "Vendas" },
  operacional: { icon: <Wrench className="h-4 w-4" />, label: "Operacional" },
};

function formatCurrency(value: number) {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  return value < 0 ? `- ${formatted}` : `+ ${formatted}`;
}

export default function ESeAssistantTab() {
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState<BusinessContext>(DEFAULT_CONTEXT);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ActivityAssistantOutput | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const { toast } = useToast();

  const handleQuickScenario = (template: string) => {
    setQuestion(template);
    const textarea = document.getElementById("question-input");
    if (textarea) {
      textarea.focus();
      const len = template.length;
      (textarea as HTMLTextAreaElement).setSelectionRange(len, len);
    }
  };

  const handleSubmit = async () => {
    if (!question.trim()) {
      toast({
        title: "Digite sua pergunta",
        description: 'Ex: "E se eu demitir a Ana Silva?"',
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const output = await runActivityAssistant({
        pergunta: question,
        contexto: {
          nomeEmpresa: context.nomeEmpresa,
          segmento: context.segmento,
          receitaMensal: context.receitaMensal,
          custosFixos: context.custosFixos,
          custosVariaveis: context.custosVariaveis,
          colaboradores: context.colaboradores.map((e) => ({
            nome: e.nome,
            cargo: e.cargo,
            atividades: e.atividades
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean),
            custoMensal: e.custoMensal,
          })),
        },
      });
      setResult(output);
    } catch {
      toast({
        title: "Erro na análise",
        description: "Não foi possível processar a simulação. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addEmployee = () => {
    setContext((prev) => ({
      ...prev,
      colaboradores: [
        ...prev.colaboradores,
        {
          id: `e-${Date.now()}`,
          nome: "",
          cargo: "",
          atividades: "",
          custoMensal: 0,
        },
      ],
    }));
  };

  const removeEmployee = (id: string) => {
    setContext((prev) => ({
      ...prev,
      colaboradores: prev.colaboradores.filter((e) => e.id !== id),
    }));
  };

  const updateEmployee = (id: string, field: keyof Employee, value: string | number) => {
    setContext((prev) => ({
      ...prev,
      colaboradores: prev.colaboradores.map((e) =>
        e.id === id ? { ...e, [field]: value } : e
      ),
    }));
  };

  const margem =
    context.receitaMensal - context.custosFixos - context.custosVariaveis;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">
              E Se<span className="text-primary">…</span>
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Simule cenários do seu negócio antes de tomar a decisão.
          </p>
        </div>
        <Building2 className="h-8 w-8 text-muted-foreground/30" />
      </div>

      {/* Context Panel */}
      <Collapsible open={contextOpen} onOpenChange={setContextOpen}>
        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-secondary/50 transition-colors text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Building2 className="h-4 w-4" />
              Contexto da empresa:{" "}
              <span className="text-foreground font-medium">
                {context.nomeEmpresa}
              </span>
              <span className="text-xs">
                · Receita R${" "}
                {context.receitaMensal.toLocaleString("pt-BR")}
                {" "}· {context.colaboradores.length} colaboradores
                {" "}· Margem R$ {margem.toLocaleString("pt-BR")}
              </span>
            </span>
            {contextOpen ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Card className="mt-2 border-dashed">
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Nome da empresa</Label>
                  <Input
                    value={context.nomeEmpresa}
                    onChange={(e) =>
                      setContext((p) => ({ ...p, nomeEmpresa: e.target.value }))
                    }
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Segmento</Label>
                  <Input
                    value={context.segmento}
                    onChange={(e) =>
                      setContext((p) => ({ ...p, segmento: e.target.value }))
                    }
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Receita mensal (R$)</Label>
                  <Input
                    type="number"
                    value={context.receitaMensal}
                    onChange={(e) =>
                      setContext((p) => ({
                        ...p,
                        receitaMensal: Number(e.target.value),
                      }))
                    }
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Custos fixos mensais (R$)</Label>
                  <Input
                    type="number"
                    value={context.custosFixos}
                    onChange={(e) =>
                      setContext((p) => ({
                        ...p,
                        custosFixos: Number(e.target.value),
                      }))
                    }
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">
                    Custos variáveis mensais (R$)
                  </Label>
                  <Input
                    type="number"
                    value={context.custosVariaveis}
                    onChange={(e) =>
                      setContext((p) => ({
                        ...p,
                        custosVariaveis: Number(e.target.value),
                      }))
                    }
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Margem atual</Label>
                  <div
                    className={`h-8 px-3 flex items-center rounded-md text-sm font-medium border ${
                      margem >= 0
                        ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                        : "text-red-400 border-red-500/30 bg-red-500/10"
                    }`}
                  >
                    R$ {margem.toLocaleString("pt-BR")}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Equipe
                  </Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={addEmployee}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar
                  </Button>
                </div>

                {context.colaboradores.map((emp) => (
                  <div
                    key={emp.id}
                    className="grid grid-cols-[1fr_1fr_auto] gap-2 items-start p-3 rounded-md bg-secondary/30"
                  >
                    <div className="space-y-1">
                      <Input
                        placeholder="Nome"
                        value={emp.nome}
                        onChange={(e) =>
                          updateEmployee(emp.id, "nome", e.target.value)
                        }
                        className="h-7 text-xs"
                      />
                      <Input
                        placeholder="Cargo"
                        value={emp.cargo}
                        onChange={(e) =>
                          updateEmployee(emp.id, "cargo", e.target.value)
                        }
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Input
                        placeholder="Atividades (separadas por vírgula)"
                        value={emp.atividades}
                        onChange={(e) =>
                          updateEmployee(emp.id, "atividades", e.target.value)
                        }
                        className="h-7 text-xs"
                      />
                      <Input
                        type="number"
                        placeholder="Custo mensal R$"
                        value={emp.custoMensal || ""}
                        onChange={(e) =>
                          updateEmployee(
                            emp.id,
                            "custoMensal",
                            Number(e.target.value)
                          )
                        }
                        className="h-7 text-xs"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive mt-0.5"
                      onClick={() => removeEmployee(emp.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Quick Scenarios */}
      <div>
        <p className="text-xs text-muted-foreground mb-2">
          Cenários rápidos:
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_SCENARIOS.map((s) => (
            <button
              key={s.label}
              onClick={() => handleQuickScenario(s.template)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border border-border bg-card hover:bg-secondary hover:border-primary/50 transition-all text-muted-foreground hover:text-foreground"
            >
              {s.icon}
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Question Input */}
      <div className="space-y-3">
        <div className="relative">
          <div className="absolute left-3 top-3 text-primary font-semibold text-sm pointer-events-none select-none">
            E se…
          </div>
          <Textarea
            id="question-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
            }}
            placeholder="eu demitir a Ana Silva? &#10;eu fizer uma retirada de R$ 15.000? &#10;minha receita cair 25%?"
            className="pl-[4.5rem] min-h-[100px] text-sm resize-none"
          />
        </div>
        <Button
          onClick={handleSubmit}
          disabled={isLoading || !question.trim()}
          className="w-full gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analisando cenários…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Simular Cenário
            </>
          )}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Ctrl+Enter para enviar
        </p>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Separator />

          {/* Header do resultado */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className="gap-1.5 text-primary border-primary/30 bg-primary/10"
              >
                {TIPO_CONFIG[result.tipoEscenario].icon}
                {TIPO_CONFIG[result.tipoEscenario].label}
              </Badge>
              <Badge
                variant="outline"
                className={URGENCY_CONFIG[result.nivelUrgencia].color}
              >
                {URGENCY_CONFIG[result.nivelUrgencia].label}
              </Badge>
            </div>
            <h2 className="text-lg font-semibold">{result.tituloAnalise}</h2>
          </div>

          {/* Impacto imediato */}
          <Card className="border-l-4 border-l-yellow-500">
            <CardContent className="p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                O que muda na hora
              </p>
              <p className="text-sm">{result.impactoImediato}</p>
            </CardContent>
          </Card>

          {/* Atividades órfãs */}
          {result.atividadesOrfas && result.atividadesOrfas.length > 0 && (
            <Card className="border-orange-500/30 bg-orange-500/5">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm text-orange-400 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Atividades sem responsável
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <ul className="space-y-1">
                  {result.atividadesOrfas.map((a, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-2 text-sm text-orange-300"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                      {a}
                    </li>
                  ))}
                </ul>
                {result.sugestoesRedistribuicao && (
                  <div className="mt-3 pt-3 border-t border-orange-500/20">
                    <p className="text-xs text-muted-foreground mb-1.5">
                      Sugestões de redistribuição:
                    </p>
                    <ul className="space-y-1">
                      {result.sugestoesRedistribuicao.map((s, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 flex-shrink-0" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Opções de cenário */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Caminhos possíveis
            </h3>
            <div className="grid gap-3">
              {result.opcoes.map((opcao, i) => (
                <Card
                  key={i}
                  className={`transition-all ${
                    opcao.recomendado
                      ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                      : ""
                  }`}
                >
                  <CardHeader className="pb-2 pt-4 px-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">
                            {opcao.nome}
                          </CardTitle>
                          {opcao.recomendado && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 border-primary/50 text-primary bg-primary/10"
                            >
                              Recomendado
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-xs">
                          {opcao.descricao}
                        </CardDescription>
                      </div>
                      <div
                        className={`text-right flex-shrink-0 ${
                          opcao.impactoFinanceiroMensal >= 0
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}
                      >
                        <p className="text-xs text-muted-foreground">
                          Impacto/mês
                        </p>
                        <p className="text-sm font-semibold">
                          {formatCurrency(opcao.impactoFinanceiroMensal)}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-3">
                    <p className="text-xs text-muted-foreground border-l-2 border-border pl-2">
                      {opcao.impactoOperacional}
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> A favor
                        </p>
                        <ul className="space-y-0.5">
                          {opcao.pontosFavoraveis.map((p, j) => (
                            <li
                              key={j}
                              className="text-xs text-muted-foreground flex items-start gap-1.5"
                            >
                              <span className="text-emerald-500 mt-0.5 flex-shrink-0">
                                ·
                              </span>
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-red-400 flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" /> Atenção
                        </p>
                        <ul className="space-y-0.5">
                          {opcao.pontosDeAtencao.map((p, j) => (
                            <li
                              key={j}
                              className="text-xs text-muted-foreground flex items-start gap-1.5"
                            >
                              <span className="text-red-500 mt-0.5 flex-shrink-0">
                                ·
                              </span>
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {opcao.acoesPrioritarias.length > 0 && (
                      <div className="pt-2 border-t border-border space-y-1.5">
                        <p className="text-xs font-medium text-muted-foreground">
                          Primeiros passos:
                        </p>
                        <ol className="space-y-1">
                          {opcao.acoesPrioritarias.map((a, j) => (
                            <li
                              key={j}
                              className="flex items-start gap-2 text-xs"
                            >
                              <span className="text-primary font-semibold flex-shrink-0 w-4">
                                {j + 1}.
                              </span>
                              {a}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Alertas */}
          {result.alertas && result.alertas.length > 0 && (
            <Card className="border-red-500/30 bg-red-500/5">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm text-red-400 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Pontos de atenção
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <ul className="space-y-1.5">
                  {result.alertas.map((a, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-red-400 mt-0.5 flex-shrink-0">
                        !
                      </span>
                      {a}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Recomendação final */}
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Parecer do consultor
              </p>
              <p className="text-sm leading-relaxed">
                {result.recomendacaoGeral}
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
