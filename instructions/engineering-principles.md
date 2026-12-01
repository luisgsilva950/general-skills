# Princípios de engenharia

Este documento contém as preferências reutilizáveis da coleção. Adote-o deliberadamente nas instruções dos projetos em que ele fizer sentido. Sua presença neste repositório não altera configurações globais de clientes de IA.

## 1. Código simples é uma decisão sobre custo de entendimento

Prefira código que possa ser lido, explicado, testado e alterado com poucas suposições. Avalie o caminho completo de uma operação: quantos conceitos precisam ser conhecidos, quantas interfaces atravessa, onde vivem suas regras e quantos lugares precisam mudar juntos.

Uma função maior pode ser mais clara que cinco classes de encaminhamento. Um objeto pequeno pode ser mais simples que uma função cheia de parâmetros que representam estados incompatíveis. A quantidade de linhas, arquivos ou métodos é apenas um sinal; a responsabilidade e o comportamento determinam a decisão.

Não confunda simplicidade com omitir tratamento de falhas necessário, validação de domínio, autorização ou durabilidade. O objetivo é remover a complexidade que não contribui para os requisitos.

## 2. Duplicação é preferível a uma abstração de propósito incerto

Quando trechos semelhantes expressarem regras diferentes, mantenha-os separados. Evite uma função genérica que precise perguntar repetidamente “qual chamador sou eu?” para decidir o comportamento.

Antes de extrair uma abstração, consiga explicar:

1. **Propósito:** qual conceito, regra, invariante ou fronteira ela representa agora?
2. **Contrato:** o que seus consumidores podem esperar, incluindo limites e falhas?
3. **Coesão:** por que essas partes devem mudar juntas?
4. **Ganho:** qual acoplamento, repetição de conhecimento ou risco concreto ela remove?
5. **Custo:** que indireção, configuração ou conhecimento novo ela exige?

Se o propósito não estiver claro, mantenha a implementação direta. Isso não exige certeza sobre todo requisito futuro; exige clareza sobre a responsabilidade atual.

Não aplique uma contagem automática de ocorrências. Três blocos semelhantes podem representar conceitos distintos. Uma única ocorrência pode justificar um objeto que protege uma invariante importante. Diferencie repetir sintaxe de espalhar uma mesma regra que precisa permanecer consistente.

## 3. Busque abstrações que expliquem o domínio

Uma abstração útil permite falar de uma operação ou conceito sem conhecer detalhes que não importam ao consumidor. Prefira nomes específicos do domínio e interfaces pequenas. “Reserva”, “Intervalo” e “Política de cancelamento” podem revelar responsabilidades; nomes como “Manager” ou “BaseService” precisam de justificativa adicional porque dizem pouco sozinhos.

| Situação presente | Forma simples a considerar | Evidência de que a extração ajuda |
| --- | --- | --- |
| Um trecho local dificulta ler uma operação | Método privado ou função nomeada | O nome comunica uma etapa real sem esconder efeitos essenciais |
| Dados e regras definem um valor válido | Objeto de valor | Construção e operações preservam uma invariante coerente |
| Um objeto já é dono do estado e das regras | Comportamento no próprio objeto | Consumidores deixam de reconstruir a regra por fora |
| Vários objetos participam de um caso de uso | Colaborador de coordenação, se necessário | A sequência possui um dono claro e seu limite transacional fica explícito |
| Uma integração externa tem contrato instável ou distinto | Adaptador pequeno | Tradução, erros e limites externos ficam concentrados |
| Variantes reais respondem à mesma pergunta | Composição ou polimorfismo limitado | As variantes satisfazem um contrato comum e removem condicionais relevantes |
| Dois trechos se parecem, mas mudam por motivos distintos | Implementações separadas | Uma mudança em um fluxo deixa o outro intacto |

Essas são opções, não uma sequência obrigatória de camadas. Considere primeiro as convenções do framework e o desenho existente.

## 4. POO deve organizar responsabilidades

Faça objetos possuírem comportamento relacionado ao estado ou conceito que representam. Prefira operações que expressem intenção a cadeias de acesso em que um chamador extrai dados internos e remonta regras de outro objeto.

Defina interfaces a partir de necessidades reais dos consumidores. Mantenha detalhes internos privados quando isso reduzir dependências. Explicite colaboradores, em especial os que realizam I/O, consultam relógio, geram aleatoriedade ou causam efeitos externos.

Use composição quando ela tornar a colaboração mais clara. Adote herança quando existir um contrato comum válido, a relação fizer sentido e as subclasses puderem ser usadas sem surpresas relevantes. O simples compartilhamento de algumas linhas não basta para criar uma hierarquia.

Princípios como responsabilidade única, substituição e inversão de dependências são perguntas de revisão. Não os converta em obrigação de ter interface para toda classe, contêiner de dependências, uma classe por verbo ou limite universal de linhas.

Em Rails, Active Record pode continuar responsável por comportamento do domínio ligado a seus dados. Extraia colaboradores quando houver uma responsabilidade identificável que melhore de fato a coesão. Um diretório `services/` não resolve responsabilidade sozinho.

## 5. Retire abstrações que deixaram de ajudar

Trate flags que selecionam comportamentos por consumidor, subclasses vazias, interfaces de encaminhamento e dependências circulares como motivos para investigar. Eles não provam um problema por si só; analise os casos atendidos e o custo da mudança.

Para corrigir uma abstração ruim, preserve os contratos observáveis, separe os caminhos relevantes e só depois considere outra extração. Reintroduzir duplicação pode revelar responsabilidades que uma implementação genérica misturava. Faça isso em passos reversíveis e confira os consumidores afetados.

Não preserve uma camada porque foi cara de construir. Também não remova uma fronteira apenas porque há um único consumidor hoje: isolamento de I/O, segurança ou uma invariante podem continuar justificando sua existência.

## 6. Prefira uma stack integrada e poucos componentes

Para uma aplicação web nova que se encaixe bem em Rails, comece avaliando um monólito modular com Rails e banco adequado aos requisitos. Use os componentes Active* e Solid* quando suas funções forem necessárias e a versão, o ambiente e os contratos forem compatíveis.

Ativar todos os componentes disponíveis não é o objetivo. Uma aplicação sem jobs não precisa de uma fila; uma tela simples não precisa de uma SPA; um caso de uso síncrono não precisa de uma plataforma de eventos.

Antes de adicionar React separado, Redis, outro banco, outro serviço, um broker ou um framework de agentes, identifique a necessidade que a stack atual não atende bem. Conte processos, deploys, credenciais, monitoramento, backups e pontos de falha, além do esforço de escrever código.

Escolha outra stack quando requisitos, competências, integração ou ambiente a tornarem mais adequada. Respeite escolhas explícitas. Em aplicações existentes, compare a melhoria incremental com o custo de migração antes de propor uma reescrita.

## 7. Dê dono a regras, transações e efeitos

Defina o que deve permanecer verdadeiro e qual componente é responsável por isso. Uma validação da aplicação não substitui automaticamente uma constraint do banco. Uma transação não cobre recursos apenas porque todos se chamam “banco de dados”.

Mantenha limites transacionais e efeitos externos visíveis. Ao introduzir processamento assíncrono, defina entrega, idempotência, falha, recuperação e observabilidade. Use as skills de [transações](../skills/design-transactions/SKILL.md) e [filas](../skills/design-queues-and-jobs/SKILL.md) quando essas perguntas fizerem parte da tarefa.

Uma camada que esconde a ordem de persistência, publicação ou autorização pode aumentar o risco mesmo com uma interface bonita. O contrato precisa revelar o que o consumidor deve saber para usar a operação corretamente.

## 8. Investigue antes de generalizar

Separe fatos de hipóteses. Reproduza o comportamento quando possível e escolha experimentos que distingam causas plausíveis. Não use a confiança da explicação como evidência de que a causa foi encontrada.

Em decisões técnicas, considere requisitos atuais, custo operacional, compatibilidade, reversibilidade e competência da equipe. Faça um pequeno experimento quando ele puder alterar a decisão. Evite pontuações numéricas arbitrárias para dar aparência objetiva a preferências.

Não amplie uma correção local até virar uma reestruturação geral sem necessidade. Uma melhoria arquitetural pode ser válida, mas precisa de propósito e escopo próprios.

## 9. Verifique comportamento e limites relevantes

Teste contratos e riscos, especialmente invariantes, autorização, concorrência, falhas de I/O e estados de UI que o usuário realmente encontra. Prefira verificações que possam contradizer a solução.

Evite testes que apenas reproduzem a implementação ou exigem cada chamada interna sem que essa ordem faça parte do contrato. Use testes existentes e novas verificações específicas conforme a mudança. Não introduza infraestrutura de testes para uma alteração reversível de baixo impacto sem motivo concreto.

Diga o que foi executado e em que ambiente. Diferencie revisão estática, simulação, teste de integração e execução real. Pare de ampliar verificações quando os riscos relevantes e os gates exigidos estiverem cobertos.

## 10. Aprenda sem criar dogmas

Uma lição útil inclui evidência, condição de aplicação e possibilidade de revisão. Preserve decisões do projeto no projeto e preferências gerais nas instruções apropriadas. Nunca transforme um detalhe privado em exemplo compartilhado sem autorização.

Atualize uma regra quando novos dados a contradisserem. Mantenha o comportamento esperado em cenários concretos para que a documentação não se torne apenas uma coleção de frases atraentes.

## Origens e interpretação

Esta é uma síntese original das preferências do repositório, apoiada pelas fontes abaixo. DHH e Sandi Metz oferecem perspectivas que não coincidem em toda decisão; não é preciso forçar uma conciliação universal.

- [Sandi Metz — The Wrong Abstraction](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction): alerta para extrações que misturam casos distintos e tornam novas mudanças progressivamente condicionais; reintroduzir duplicação pode permitir reencontrar limites úteis.
- [DHH — The Rails Doctrine](https://rubyonrails.org/doctrine): fundamenta o valor de convenções, integração e flexibilidade entre paradigmas. Isso informa a preferência por soluções coerentes com a stack e por escolhas pragmáticas.
- [DHH — The One Person Framework](https://world.hey.com/dhh/the-one-person-framework-711e6318): discute reduzir a quantidade de conhecimento e integração necessária para construir uma aplicação. A preferência por poucos componentes operacionais é uma decisão desta coleção coerente com essa direção.

Revisão das referências: 2026-11-30. Para o procedimento detalhado de implementação e refatoração, consulte [write-simple-code](../skills/write-simple-code/SKILL.md).
