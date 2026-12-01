# Como contribuir

Uma contribuição útil melhora uma decisão ou uma ação concreta do agente. O tamanho do arquivo, a quantidade de regras e o número de ferramentas mencionadas não medem a qualidade da skill.

## Escolha o lugar certo

| Mudança | Local |
| --- | --- |
| Preferência durável que deve orientar o projeto inteiro | `instructions/engineering-principles.md` e, quando aplicável, `AGENTS.md` |
| Procedimento reutilizável com gatilhos específicos | `skills/<nome>/SKILL.md` |
| Exemplo, detalhe de uma stack ou justificativa extensa | `skills/<nome>/references/` |
| Cenário que revela uma falha ou protege um comportamento | `skills/<nome>/evals/cases.json` |
| Evidência temporária, progresso ou detalhe privado de um projeto | Contexto do projeto correspondente, fora desta coleção geral |

Antes de criar outra skill, confira se uma existente já tem o mesmo propósito. Separe skills quando a seleção e os procedimentos forem realmente diferentes. Evite uma skill genérica que tente substituir todo o trabalho de engenharia.

## Escreva para execução

Descreva o problema que dispara a skill no campo `description`, incluindo limites que evitem ativações irrelevantes. No corpo, diga quais artefatos inspecionar, como comparar opções, quais erros concretos evitar e qual resultado entregar.

Para uma alteração relevante, cubra pelo menos:

1. A decisão ou comportamento que deve mudar.
2. A evidência necessária e o que fazer quando ela não estiver disponível.
3. Um caso comum e um caso que revele um erro plausível.
4. O critério de verificação e os limites do resultado.

Use linguagem direta. Evite obrigações universais como adicionar uma camada, instalar uma ferramenta, criar uma fila ou rodar uma auditoria completa em qualquer tarefa. Uma regra deve ter motivo e condições de aplicação.

### Detalhe sem inflar o contexto

Mantenha o procedimento principal no `SKILL.md`. Adicione referências para exemplos, semântica específica de versões, comparações de tecnologia ou análise mais longa. Ligue essas referências diretamente a partir da skill e explique quando consultá-las.

Uma skill deve continuar útil quando seu diretório for copiado sozinho. Não faça o procedimento depender de caminhos pessoais, de diretórios fora da skill ou de um estado oculto de outra conversa. Referências a skills complementares podem sugerir composição, sem impedir o uso independente.

## Use fontes de forma responsável

Prefira documentação oficial, especificações, código do projeto e textos dos próprios autores. Verifique a versão aplicável. Uma página de documentação `next`, `main` ou `current` pode descrever uma versão diferente da instalada.

Nos arquivos de referência, registre a data de revisão e explique a contribuição de cada fonte. Separe uma recomendação do repositório de uma afirmação comprovada pela fonte. Não atribua ao autor uma regra mais absoluta que a publicada.

Escreva exemplos e sínteses originais. Se incorporar material de terceiros, verifique e preserve sua licença e atribuição. A presença de um link não concede licença para copiar o conteúdo.

## Verifique a mudança

Use Python 3.10 ou superior. Execute na raiz para preparar o ambiente e validar:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python scripts/validate.py
```

O arquivo `requirements-dev.txt` fixa PyYAML, usado para analisar o YAML dos arquivos. A CI usa Python 3.12, instala o mesmo arquivo de dependências e executa o mesmo validador; o ambiente virtual local apenas isola a instalação.

Se mudar o comportamento de uma skill, adicione ou ajuste um cenário que possa detectar a regressão. O cenário deve conter um pedido plausível, os comportamentos esperados e as condições de falha. Prefira critérios observáveis a exigências sobre palavras exatas ou estrutura de resposta.

Na avaliação comportamental, mantenha os critérios fora do contexto do agente que resolve a tarefa. Uma análise textual, um teste executado em ambiente isolado e um experimento real com um modelo são resultados distintos; registre qual ocorreu. Veja [docs/evaluations.md](docs/evaluations.md).

Escolha verificações proporcionais à mudança. Uma correção de link precisa de validação do link; uma mudança sobre transações precisa de um cenário que exercite a semântica alterada. Não amplie testes indefinidamente depois que o risco relevante estiver coberto.

## Abra um PR revisável

Explique o problema, a mudança e o comportamento resultante. Inclua as verificações realmente realizadas e as limitações materiais. Para decisões com custo duradouro, use o [registro de decisão](templates/decision-record.md); não exija um registro para alterações triviais.

Não inclua segredos, dados pessoais, URLs internas, transcrições privadas ou detalhes de clientes em exemplos. Use cenários sintéticos que preservem o problema técnico.
