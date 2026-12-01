# general-skills

Skills e instruções para desenvolver software com clareza, bons fundamentos e poucos componentes. O objetivo é ajudar um agente a fazer escolhas concretas, implementar, verificar e aprender com evidências.

**Filosofia central: prefira código direto e alguma duplicação a uma abstração ruim. Crie abstrações quando seu propósito atual estiver claro, sua interface fizer sentido e elas reduzirem o custo de entender ou mudar o sistema.**

Esta coleção favorece convenções, sistemas integrados, objetos com responsabilidades coerentes e decisões proporcionais ao problema. Rails com os componentes Active* e Solid* é a preferência inicial para aplicações adequadas a essa stack; cada componente precisa atender a uma necessidade. Requisitos, ambiente e decisões explícitas do projeto continuam determinantes.

## Comece por aqui

1. Leia os [princípios de engenharia](instructions/engineering-principles.md) e adote o trecho relevante nas instruções do seu projeto.
2. Escolha no catálogo as skills relacionadas à tarefa. O [guia de uso](docs/usage.md) explica composição, instalação e limites de portabilidade.
3. Para criar um projeto, comece por [start-simple-project](skills/start-simple-project/SKILL.md). Para implementação ou refatoração, combine a skill da stack com [write-simple-code](skills/write-simple-code/SKILL.md).
4. Ao contribuir, siga [CONTRIBUTING.md](CONTRIBUTING.md) e execute a validação abaixo.

As instruções das skills estão em inglês para reutilização em diferentes ferramentas. A resposta ao usuário deve seguir o idioma da conversa. Os guias deste repositório estão em português.

### Validar a coleção

Use Python 3.10 ou superior. A única dependência de desenvolvimento é o parser YAML indicado em [requirements-dev.txt](requirements-dev.txt):

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python scripts/validate.py
```

O comando valida a estrutura dos arquivos e dos cenários. Ele não executa avaliações com modelos nem comprova os comportamentos descritos pelas skills.

## Catálogo

### Código e formas de pensar

| Skill | Quando usar | Resultado esperado |
| --- | --- | --- |
| [write-simple-code](skills/write-simple-code/SKILL.md) | Implementação, refatoração, revisão de POO e decisões sobre abstrações | Código legível, responsabilidade explícita e abstrações justificadas pelo problema atual |
| [investigate-causality](skills/investigate-causality/SKILL.md) | Bugs, regressões, lentidão ou comportamento inesperado | Hipóteses comparadas com evidências e um experimento que distingue as causas possíveis |
| [design-contracts-and-invariants](skills/design-contracts-and-invariants/SKILL.md) | APIs, componentes, estados, integrações e concorrência | Contratos com dono, invariantes, erros e comportamento de compatibilidade definidos |
| [compare-technical-options](skills/compare-technical-options/SKILL.md) | Escolha de arquitetura, biblioteca, protocolo ou novo componente | Decisão explicável por requisitos, custo operacional e evidências relevantes |
| [learn-from-engineering-work](skills/learn-from-engineering-work/SKILL.md) | Aprender um tema ou transformar correções em conhecimento reutilizável | Lições verificáveis, com escopo, fonte e condições para revisão |

### Arquitetura, produto e segurança

| Skill | Quando usar | Resultado esperado |
| --- | --- | --- |
| [start-simple-project](skills/start-simple-project/SKILL.md) | Projeto do zero, MVP ou redução de infraestrutura inicial | Menor stack suficiente e primeira funcionalidade utilizável |
| [design-transactions](skills/design-transactions/SKILL.md) | Atomicidade, isolamento, locks e efeitos após commit | Limite transacional real e estratégia explícita para falhas e concorrência |
| [design-queues-and-jobs](skills/design-queues-and-jobs/SKILL.md) | Jobs, filas, retries, duplicatas e recuperação | Contratos de entrega e processamento, tecnologia proporcional e operação recuperável |
| [secure-application-design](skills/secure-application-design/SKILL.md) | Autenticação, autorização, entrada não confiável e integração com ferramentas | Fronteiras de segurança verificadas com achados e limitações claros |
| [design-system-development](skills/design-system-development/SKILL.md) | Tokens, componentes, estados, acessibilidade e consistência visual | Sistema visual original, implementável na stack existente e validado em telas reais |

### Tecnologias

| Skill | Foco |
| --- | --- |
| [rails-engineering](skills/rails-engineering/SKILL.md) | Active Record, consultas, constraints, transações, migrações, callbacks e jobs |
| [ruby-engineering](skills/ruby-engineering/SKILL.md) | Contratos de métodos, mutação, erros, recursos, gems e concorrência |
| [react-engineering](skills/react-engineering/SKILL.md) | Estado, efeitos, requisições, composição, renderização e desempenho medido |
| [postgres-engineering](skills/postgres-engineering/SKILL.md) | SQL, planos, índices, locks, isolamento, migrações e conexões |
| [python-engineering](skills/python-engineering/SKILL.md) | Ambiente, pacotes, imports, tipos, recursos e código assíncrono |
| [langchain-engineering](skills/langchain-engineering/SKILL.md) | LangChain/LangGraph, ferramentas, estado, persistência, interrupções e replay |
| [ruby-llm-engineering](skills/ruby-llm-engineering/SKILL.md) | RubyLLM, provedores, ferramentas, streaming, contexto, persistência e avaliação |

## O que existe em cada skill

| Caminho | Função |
| --- | --- |
| `skills/<nome>/SKILL.md` | Gatilhos de uso e procedimento principal |
| `skills/<nome>/references/` | Detalhes, exemplos, tradeoffs e fontes para leitura sob demanda |
| `skills/<nome>/evals/cases.json` | Cenários com comportamento esperado e condições de falha |
| `skills/<nome>/agents/openai.yaml` | Metadados opcionais para clientes que reconheçam esse formato |

O núcleo usa o formato [Agent Skills](https://agentskills.io/specification). A descoberta e a ativação dependem do cliente. Clonar este repositório não instala todas as skills automaticamente, e os arquivos de avaliação não executam testes de modelos por conta própria.

## Instruções e harness

| Caminho | Função |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Orientação para agentes que trabalham neste repositório |
| [instructions/engineering-principles.md](instructions/engineering-principles.md) | Filosofia reutilizável de código, arquitetura e verificação |
| [docs/usage.md](docs/usage.md) | Como adotar e combinar as skills sem carregar tudo na conversa |
| [docs/harness.md](docs/harness.md) | Como organizar contexto, permissões, ferramentas, progresso e aprendizado |
| [docs/evaluations.md](docs/evaluations.md) | Como distinguir validação estrutural de avaliação comportamental |
| [templates/decision-record.md](templates/decision-record.md) | Registro curto para decisões que merecem ser preservadas |
| [templates/learning-note.md](templates/learning-note.md) | Registro de uma lição com evidência e escopo |
| [scripts/validate.py](scripts/validate.py) | Validação local da estrutura e dos arquivos da coleção |

O harness proposto começa com instruções claras, contexto do projeto, ferramentas existentes e verificações específicas. Adicione automação, memória persistente ou múltiplos agentes quando isso resolver um problema observado. Não é necessário criar um framework próprio para utilizar esta coleção.

## Referências e manutenção

Cada skill aponta para as fontes que sustentam suas orientações. APIs dependentes de versão precisam ser conferidas no projeto e na documentação correspondente. As referências de design são inspiração para análise; elas não constituem especificações oficiais completas dos produtos citados.

A filosofia de simplicidade reúne preferências deste repositório e aprendizados de [Sandi Metz](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction) e da [Rails Doctrine, de DHH](https://rubyonrails.org/doctrine). Os autores não são tratados como uma doutrina única. O detalhamento das decisões está nos [princípios](instructions/engineering-principles.md) e na skill [write-simple-code](skills/write-simple-code/SKILL.md).

Os cenários e verificações devem evoluir com falhas reais e requisitos novos. Uma revisão de documentação ou um resultado positivo em um cenário é evidência limitada; não é garantia universal de correção.
