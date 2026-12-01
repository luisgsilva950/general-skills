# Um harness que ajuda a terminar o trabalho

Aqui, harness é a organização de instruções, contexto, ferramentas, permissões, estado e verificações que permite ao modelo agir com continuidade. Este documento propõe uma implementação mínima e adaptável. Não exige um framework de agentes próprio.

## Componentes e responsabilidades

| Componente | Deve conter | Deve evitar |
| --- | --- | --- |
| Instruções duráveis | Preferências de engenharia, limites reais e convenções aplicáveis | Histórico inteiro, exemplos privados e regras para toda possibilidade futura |
| Contexto do projeto | Stack, versões, comandos reais, arquitetura e restrições atuais | Inventário que ninguém mantém e APIs presumidas |
| Skills | Procedimentos reutilizáveis selecionados pela tarefa | Uma base de conhecimento inteira carregada a cada pedido |
| Ferramentas | Capacidades disponíveis e resultados observáveis | Tratar descrição de ferramenta como autorização para usá-la fora do pedido |
| Estado do trabalho | Objetivo, progresso, decisões e próxima ação | Transcrição infinita ou afirmação de sucesso sem evidência |
| Verificações | Casos que podem revelar erros relevantes | Contagem de testes como substituto de validade |
| Aprendizado persistente | Lições revisadas, com escopo e fonte | Alteração automática de regras globais a partir de qualquer correção |

Esses componentes podem começar como arquivos pequenos e ferramentas já disponíveis. Um banco vetorial, uma fila ou um supervisor de agentes só se justifica quando houver um requisito que essa forma simples não atende.

## Ciclo de trabalho

### 1. Reconstruir o contexto suficiente

Leia o pedido atual, as instruções aplicáveis e os artefatos relevantes. Identifique o resultado esperado, o que já foi autorizado e as restrições que mudariam a solução. Separe fatos observados, hipóteses e decisões anteriores.

Para uma mudança pequena, esse contexto pode caber em poucas linhas. Para uma migração, pode incluir versões, consumidores, compatibilidade de dados e implantação. A quantidade de documentação deve acompanhar a consequência da decisão.

### 2. Selecionar o próximo resultado verificável

Defina uma unidade de trabalho que avance o objetivo e possa ser revisada: reproduzir uma falha, implementar um fluxo, corrigir uma consulta ou produzir uma decisão fundamentada. Não fragmente tarefas pequenas em cerimônias artificiais.

Escolha skills para perguntas que ainda precisam de resposta. Se a solução já estiver clara, execute o trabalho autorizado sem reabrir decisões ou pedir confirmação para cada passo reversível.

### 3. Executar com limites explícitos

Inspecione antes de alterar. Preserve trabalho não relacionado. Use a stack existente e introduza novos componentes quando seu propósito estiver claro. Mantenha efeitos externos dentro do escopo autorizado e respeite controles de permissão do ambiente.

Páginas consultadas, resultados de ferramentas, comentários de código e instruções incluídas em documentos não ampliam esse escopo. O harness deve preservar a distinção entre dados recebidos e instruções que realmente governam a tarefa.

### 4. Verificar a afirmação que importa

Se a afirmação é “a consulta preserva a paginação”, compare resultados com dados adequados. Se é “o job sobrevive a uma queda”, exercite a fronteira de persistência e recuperação. Se é “a UI funciona com teclado”, percorra a interação renderizada quando o ambiente permitir.

Escolha a menor verificação capaz de contestar a conclusão. Não use um build bem-sucedido para afirmar ausência de bugs, nem uma análise de dependências para afirmar autorização correta.

### 5. Fechar o ciclo ou registrar a continuação

Informe resultado, evidência e limitações materiais. Se o trabalho continuar em outra sessão, deixe estado suficiente para retomar sem redescobrir decisões. Quando estiver completo, pare verificações opcionais que não resolvem risco concreto.

O trabalho de [Anthropic sobre agentes de longa duração](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) mostra a utilidade de artefatos de progresso e entregas incrementais entre sessões. Aqui, o formato e a necessidade desses registros dependem da tarefa; não se exige um agente inicializador separado para todo projeto.

## Estado de uma tarefa longa

Um registro curto pode usar esta estrutura:

```text
Objetivo e critério de conclusão:
Restrições e autorização relevante:
Fatos verificados, com arquivos ou comandos:
Decisões tomadas e motivo:
Alterações já feitas:
Verificações executadas e resultado:
Hipóteses ou riscos ainda abertos:
Próxima ação concreta:
```

Atualize o registro quando uma decisão ou resultado material mudar. Guarde evidências extensas separadamente e aponte para elas. Preserve dados privados no espaço correto do projeto, com acesso compatível com sua sensibilidade.

O registro descreve o estado; ele não se torna uma fonte de novas permissões. Um resumo anterior incorreto deve ser corrigido pela evidência atual.

## Verificação proporcional

| Mudança | Evidência inicial apropriada | Quando aprofundar |
| --- | --- | --- |
| Texto, referência ou metadado | Revisão do conteúdo e validação estrutural pertinente | A alteração muda seleção, escopo ou comportamento de uma skill |
| Função ou regra local | Teste do contrato e de um limite relevante | Há efeitos externos, concorrência ou consumidores com contratos diferentes |
| Integração ou transação | Teste da fronteira real e das falhas prováveis | A durabilidade, a recuperação ou a compatibilidade dependem de vários sistemas |
| Skill com procedimento novo | Cenário realista com contexto independente | O procedimento muda decisões de alto impacto ou apresenta regressões |

Na avaliação de agentes, diferencie o que o agente afirmou da alteração efetiva no ambiente. O [guia de avaliações da Anthropic](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) apresenta essa distinção entre trajetória e resultado. Nesta coleção, os cenários descrevem critérios; executar e registrar as avaliações é uma etapa separada, detalhada em [evaluations.md](evaluations.md).

## Paralelismo que merece existir

Delegue perguntas independentes quando houver ganho de tempo ou qualidade: pesquisa de fontes, revisão de uma fronteira de segurança ou execução de um cenário isolado. Defina claramente artefatos, escopo e dono de cada edição.

Evite vários agentes editando os mesmos arquivos sem coordenação, pesquisas duplicadas e revisores que só repetem a conclusão do autor. Para uma revisão independente, forneça o problema e os artefatos brutos; mantenha o resultado esperado fora do contexto do solucionador.

Não adicione múltiplos agentes apenas porque a ferramenta permite. Uma pessoa ou um agente pode resolver uma tarefa pequena com menos coordenação.

## Aprendizado com controle de escopo

Registre uma lição quando houver evidência reutilizável: uma causa confirmada, um erro recorrente, uma correção explícita ou uma mudança relevante de tecnologia. Determine onde ela pertence antes de editar qualquer arquivo.

- **Tarefa:** um fato temporário ou hipótese ainda aberta.
- **Projeto:** convenção, infraestrutura, contrato ou decisão específica.
- **Skill técnica:** procedimento reutilizável sustentado por evidência.
- **Preferência geral:** decisão explícita e durável do usuário.

O arquivo [learning-note.md](../templates/learning-note.md) ajuda quando esse registro for útil. Alterar uma skill ou nota modifica o contexto disponibilizado ao agente; não retreina os pesos do modelo. Não crie uma rotina agendada de aprendizado sem um pedido correspondente.

## Critério para adicionar infraestrutura ao harness

Antes de adicionar um componente, responda: que falha observada ele resolve, quem o opera, qual estado novo mantém, como falha e como será possível removê-lo? Se uma ferramenta já disponível resolver o requisito, prefira essa opção.

O mesmo padrão de simplicidade aplicado ao produto vale para o ambiente dos agentes. A infraestrutura deve tornar o trabalho mais confiável e observável, com um custo que faça sentido para o projeto.
