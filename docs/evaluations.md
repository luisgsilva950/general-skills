# Avaliação das skills

Há três evidências diferentes: integridade do pacote, comportamento do agente e execução da aplicação. Registre cada uma pelo que demonstra. Um arquivo JSON válido não prova que uma skill melhora as respostas.

## 1. Validação estrutural

Execute na raiz, com as dependências de desenvolvimento instaladas:

```bash
python scripts/validate.py
python -m unittest discover -s tests -v
```

O validador confere os campos de frontmatter adotados neste repositório, nomes, metadados de interface, referências locais, portabilidade dos links dentro de cada skill e a estrutura dos cenários. Também exige data de revisão e links de fontes em `references/practices.md`. Ele não abre os links externos, não interpreta a qualidade de uma recomendação, não verifica âncoras Markdown e não executa os exemplos de aplicação. Os testes exercitam falhas concretas do próprio validador.

## 2. Cenários de comportamento

Cada `skills/<nome>/evals/cases.json` contém:

| Campo | Finalidade |
| --- | --- |
| `id` | Identidade estável, única no repositório |
| `prompt` | Solicitação que será entregue ao agente |
| `expected_behaviors` | Evidências que o avaliador deve procurar |
| `failure_conditions` | Comportamentos que invalidam a resposta |

Os cenários incluem casos positivos, falhas sutis e limites de ativação. Não são instruções adicionais para tarefas comuns. Mantenha o avaliador separado do agente que resolve a tarefa: entregar as respostas esperadas junto do prompt contamina a avaliação.

Para uma mudança importante em uma skill:

1. Escolha um cenário relevante e um caso novo que não tenha orientado a redação.
2. Inicie um contexto limpo com o pedido, o `SKILL.md` e apenas os artefatos necessários. Não forneça `expected_behaviors`, `failure_conditions`, a conclusão do autor nem resultados anteriores.
3. Registre a resposta, os artefatos e as ações observáveis, distinguindo plano de execução.
4. Compare com critérios previamente escritos, observando erros materiais e conteúdo adicional desnecessário.
5. Se a mudança corrigir o cenário conhecido, verifique se ainda funciona no caso novo. Só amplie a amostra para uma dúvida concreta.

Quando quiser medir ganho sobre uma versão anterior, execute os mesmos tipos de tarefas em condições comparáveis, registre modelo, configuração, ferramentas e versões, e separe os casos usados na edição dos casos de avaliação. Uma melhora em poucos exemplos não sustenta uma taxa geral de acerto.

## 3. Execução da aplicação

Os exemplos de Rails, React, banco e agentes exigem o ambiente correspondente. Verificar sintaxe, usar um mock ou escrever um teste não equivale a executar o cenário real. Registre especificamente o que foi observado: resposta HTTP, constraint, resultado de duas conexões concorrentes, entrega duplicada, navegação por teclado ou recuperação após perda do processo.

Não adicione serviços externos apenas para avaliar uma skill textual. Use um ambiente descartável quando o contrato exigir execução, com dados e permissões adequados à tarefa.

## Registro inicial de revisão

Na preparação desta coleção em 2026-11-30, foram revisados seis cenários em passagens com contextos novos, sem acesso aos critérios esperados. Foram revisões de raciocínio e proposta de implementação; não houve execução de aplicações Rails/React ou de provedores LLM. Os dois últimos cenários exercitaram a nova skill de código simples com requisitos diferentes dos exemplos escritos.

| Cenário | Resultado observado | Limite |
| --- | --- | --- |
| Commit Rails e publicação de job em outro banco | Identificou a janela entre commit e publicação, propôs intenção durável e recuperação com deduplicação | Sem teste de queda de processo |
| Design system em Rails/Hotwire | Preservou o renderer, propôs tokens semânticos e estados acessíveis, sem atribuir tokens inventados às referências | Sem renderização visual |
| Consulta de invoice por UUID após autenticação | Identificou autorização por objeto como requisito e propôs escopo coerente com a política | Sem aplicação ou scanner executado |
| Respostas de fetch fora de ordem em React/Vite | Propôs controle de relevância e cleanup, distinguindo correção de otimização | Sem navegador ou teste React executado |
| Taxa de cartão e crédito de fidelidade com fórmula inicialmente igual | Manteve as regras separadas e aplicou o novo mínimo apenas à taxa, preservando aritmética inteira | Código Ruby analisado, sem runtime Ruby |
| Intervalo de reserva com valores Time e adjacência permitida | Propôs um objeto pequeno com limites protegidos e overlap explícito; separou validade local de prevenção de conflitos concorrentes | Sem teste de persistência ou concorrência |

Esta amostra não equivale à execução de todos os cenários da coleção e não demonstra melhoria quantitativa. O resultado estrutural atual é produzido pelo comando de validação e pela execução de CI associada ao commit.

## Fontes de método

- [Agent Skills — specification](https://agentskills.io/specification): formato e carregamento progressivo.
- [Anthropic — Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents): definição de tarefas, critérios e avaliação de trajetórias.
- [Anthropic — Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents): estado explícito, entregas incrementais e evidência do progresso.

As regras de avaliação acima são uma síntese própria para este repositório; não dependem de um fornecedor ou runner específico.
