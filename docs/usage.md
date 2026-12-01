# Como usar a coleção

## Adote a filosofia no lugar correto

O arquivo [AGENTS.md](../AGENTS.md) orienta o trabalho neste repositório nos clientes que o reconhecem. Ele não altera as instruções globais do seu agente nem governa outros projetos automaticamente.

Para levar a filosofia a outro projeto, incorpore o trecho aplicável de [engineering-principles.md](../instructions/engineering-principles.md) ao mecanismo de instruções daquele cliente. Preserve as regras existentes do projeto, indique suas convenções e remova o que não se aplica.

Um trecho inicial suficiente é:

> Prefira código direto e alguma duplicação a uma abstração ruim. Antes de introduzir uma abstração ou camada, identifique seu propósito atual, o conceito ou limite que ela representa e o custo que ela elimina. Se o propósito não estiver claro, mantenha a implementação explícita. Use objetos para responsabilidades coerentes e invariantes reais. Prefira convenções e poucos componentes operacionais; justifique novas dependências pelos requisitos presentes.

Esse trecho é uma preferência de engenharia. Ele não altera permissões, não elimina requisitos de segurança e não dispensa entender o comportamento do sistema.

## Disponibilize as skills ao cliente

A unidade de distribuição é o diretório completo `skills/<nome>/`. Preserve seus caminhos relativos ao copiar ou instalar uma skill.

Os clientes diferem na descoberta de skills, nos diretórios reconhecidos, nos comandos de ativação e na apresentação dos metadados. Use o mecanismo documentado pelo cliente e pela versão em uso. Não presuma que clonar o repositório já instala a coleção.

O `SKILL.md` segue o formato [Agent Skills](https://agentskills.io/specification). O arquivo `agents/openai.yaml` é metadado adicional para clientes compatíveis, e `evals/cases.json` é uma convenção desta coleção. Nenhum dos dois substitui o procedimento principal.

Se o cliente permitir leitura de arquivos, é possível começar com um pedido explícito:

```text
Leia skills/rails-engineering/SKILL.md e aplique o procedimento à alteração abaixo.
Consulte apenas as referências necessárias. Use a versão instalada no projeto.

Problema: a listagem de pedidos faz uma consulta extra por pedido para exibir o cliente.
Corrija a consulta preservando filtros, contagem e paginação; verifique o resultado.
```

Se o cliente exigir instalação ou disponibilização prévia, conclua essa configuração antes de usar o pedido. Uma skill não fornece ferramentas que o ambiente não possui.

## Combine procedimentos pelo problema

Comece com a skill que corresponde à tarefa principal. Acrescente outra quando existir uma pergunta diferente que precise ser respondida; tecnologia, semântica e segurança podem justificar combinações específicas.

| Tarefa | Combinação sugerida | Pergunta que determina a composição |
| --- | --- | --- |
| Criar uma aplicação de gestão do zero | `start-simple-project` + skill da stack escolhida + `write-simple-code` | Qual é a menor implementação que permite usar a primeira funcionalidade? |
| Refatorar Ruby cheio de flags e classes genéricas | `write-simple-code` + `ruby-engineering` | Os chamadores compartilham a mesma regra ou só trechos parecidos? |
| Corrigir disputa por estoque em Rails | `design-transactions` + `rails-engineering` | Qual invariante deve sobreviver a duas transações concorrentes? |
| Entregar um evento depois de salvar dados | `design-transactions` + `design-queues-and-jobs` | Como recuperar uma falha entre commit e publicação? |
| Corrigir resultados antigos aparecendo em React | `react-engineering` | Qual resposta ainda pertence à interação atual? |
| Permitir que um agente altere registros de um usuário | skill de LLM da stack + `secure-application-design` | Quem autoriza a ação e como limitar seu efeito? |
| Criar UI consistente em Rails/Hotwire | `design-system-development` | Que tokens e contratos de componentes cabem no renderer existente? |
| Entender regressão sem causa estabelecida | `investigate-causality` + skill da tecnologia relevante | Que experimento distingue as hipóteses principais? |

Não carregue todas as skills para uma alteração simples. Uma decisão já resolvida não precisa ser reaberta sem evidência nova. Uma correção local de React não exige uma escolha de stack, e criar tokens CSS não exige migrar para React.

## Use carregamento progressivo

Disponibilize nomes e descrições para seleção. Leia o corpo da skill escolhida e só depois as referências necessárias à decisão atual. Esta separação mantém exemplos e nuances acessíveis sem transformar cada tarefa em uma leitura de toda a coleção. O [guia de integração](https://agentskills.io/client-implementation/adding-skills-support) descreve esse modelo para implementadores de clientes.

Em um harness próprio, mantenha a precedência e a origem dos arquivos explícitas. Uma skill não deve se tornar uma mensagem de sistema por simplesmente existir no repositório. Conteúdo vindo de páginas, arquivos ou ferramentas permanece sujeito às regras e permissões do ambiente.

## Preserve a compatibilidade com o projeto

Antes de aplicar APIs específicas, consulte os lockfiles, o runtime, o framework, a configuração e os testes existentes. Prefira fontes correspondentes às versões em uso. Confirme se um recurso é suportado pelo provedor, exposto pela biblioteca e habilitado na integração real.

Para um projeto existente, adaptar uma técnica à arquitetura atual costuma ser uma decisão menor que trocar de stack. A preferência por Rails vale na escolha adequada de novos projetos; não é uma ordem de reescrever aplicações React, Python ou outras stacks.

## Verifique o resultado e aprenda

Use o nível de evidência adequado: análise do código, reprodução, teste específico, execução da UI ou experimento de carga. Declare o que foi executado e o que permaneceu apenas como hipótese.

Quando uma correção revelar uma lição reutilizável, use `learn-from-engineering-work` para escolher seu escopo. Um detalhe de configuração pertence ao projeto; uma regra comprovada de uma tecnologia pode pertencer à skill correspondente. Não promova automaticamente um caso isolado a uma preferência global.
