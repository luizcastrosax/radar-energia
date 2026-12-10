# Radar Energia · AL e PE

Prospecção de empresas com perfil de alto consumo de energia em Alagoas e Pernambuco, com CRM e captação de clientes pela fatura (dentro da LGPD). Mesma engenharia da Vila Evolução: GitHub Pages + Supabase, tudo no plano gratuito.

## O que tem
- **Buscar**: estado → cidade → segmento → faixa de conta estimada. Cada empresa mostra CNPJ, endereço, telefone e e-mail cadastrados na Receita e a **estimativa** de conta por segmento e porte (`data/segmentos.json`).
- **Enviar proposta**: abre o WhatsApp com a mensagem do licenciado (editável em Conta) e já coloca a empresa no CRM como "Contatado".
- **CRM**: Novo → Contatado → Proposta → Negociando → Fechado/Perdido, valor real da fatura, anotações e data de retorno. Uma empresa fica com um licenciado por vez; os outros veem "Em atendimento".
- **Captar**: link pessoal do licenciado (`?ref=ID`). O cliente (empresa ou pessoa física) envia a conta de luz e aceita o termo de consentimento. É o único lugar com consumo **real**.
- **Admin**: libera licenciados, muda papéis, vê totais, atualizações da base e pedidos de exclusão.
- **Exclusão LGPD**: página pública `?sair` remove CNPJ, telefone ou e-mail da base (e continua removido nas próximas atualizações).

## De onde vêm os dados
Dados abertos do CNPJ da Receita Federal (empresas ativas, CNAE principal nos segmentos de `data/segmentos.json`, sem administração pública). Não existe fonte pública de consumo de energia por empresa: o valor da busca é estimativa e sempre aparece com esse rótulo.

## Atualização automática
`.github/workflows/atualizar-dados.yml` roda todo dia 22 (ou manualmente em Actions → Run workflow):
1. acha o mês mais recente publicado pela Receita;
2. baixa e filtra os 10 arquivos de Estabelecimentos e os 10 de Empresas (em paralelo);
3. junta tudo, estima a conta, comprime e **criptografa** (AES-256 + RSA, chave pública em `tools/chave_publica.pem`);
4. publica o pacote no ramo `dados` e chama a função `importar` do Supabase, a única que lê a chave privada (guardada na tabela interna `config_privada`, sem acesso público).

## Estrutura
- `index.html`, `config.js`, `supabase.js`, ícones e manifest: o app (GitHub Pages, raiz do ramo `main`).
- `supabase/schema.sql`: tabelas, regras de acesso (RLS), bucket privado `faturas`.
- `supabase/functions/importar`: importação do pacote criptografado.
- `tools/receita.py`: robô da Receita. `tests/mobile.py`: teste ponta a ponta no celular (Supabase simulado).

## Primeiro acesso
A primeira conta criada vira administrador. As seguintes ficam pendentes até o admin liberar.
