// Radar Energia · plano das campanhas de divulgação (Google Ads e Meta Ads)
// Textos do Google: títulos até 30 caracteres, descrições até 90 (conferido por tests/planos_check.py).
// Valores de verba são SUGESTÃO para começar; quem decide é o administrador.
window.PLANOS = {
  summit: {
    resumo: 'Convite para o iGreen Summit presencial. Prioridade: Maceió; depois o restante de Alagoas. A arte e a data mudam todo mês.',
    meta: {
      objetivo: 'Conversas no WhatsApp (clique para o WhatsApp)',
      publico: [
        'Conjunto 1 · Maceió e raio de 25 km · 21 a 60 anos · público amplo (Advantage+)',
        'Conjunto 2 · Restante de Alagoas · 21 a 60 anos · só depois que o conjunto 1 estiver rodando'
      ],
      posicionamentos: 'Automáticos (Feed, Stories e Reels do Instagram e Facebook)',
      textos: [
        'iGreen Summit em Maceió 🌱 Dia {data}, {inicio}. Conheça de perto a iGreen: desconto na conta de luz, telecom e como se tornar licenciado. Vagas limitadas, confirme sua presença pelo WhatsApp.',
        'Você já ouviu falar da iGreen e quer entender como funciona? Venha ao iGreen Summit Maceió, {data}. Toque em "Enviar mensagem" e garanta seu lugar.'
      ],
      titulo: 'iGreen Summit Maceió · {data}',
      botao: 'Enviar mensagem (WhatsApp)',
      cuidado: 'Não prometa ganhos nem valores de renda no anúncio: o Meta reprova promessas de renda. Fale do evento e do que a pessoa vai conhecer.',
      verba: 'Aprovado: verba mínima de teste, cerca de R$ 6/dia (o mínimo que o Meta aceita na conta), até a véspera do evento. A cada mês, trocar a arte e a data.'
    },
    google: {
      tipo: 'Rede de Pesquisa · local',
      local: 'Maceió + 40 km (depois Alagoas)',
      palavras: ['"igreen maceió"', '"igreen summit"', '"igreen energy maceió"', '"licenciado igreen"', '"evento de negócios maceió"', '"empreender em maceió"', '"oportunidade de negócio maceió"', '"renda extra maceió"'],
      negativas: ['vaga', 'emprego', 'curso gratuito', 'concurso', 'golpe', 'reclame aqui', 'login', 'escritório virtual'],
      titulos: ['iGreen Summit Maceió', 'Evento Presencial em Maceió', 'Conheça a iGreen de Perto', 'Garanta Sua Vaga', 'Energia, Telecom e Negócios', 'Confirme Pelo WhatsApp', 'Vagas Limitadas'],
      descricoes: ['Encontro presencial da iGreen em Maceió. Conheça as soluções e a oportunidade.', 'Confirme sua presença em poucos segundos. Check-in a partir das 14h.'],
      verba: 'Aprovado: verba mínima de teste, R$ 5/dia.'
    }
  },
  telecom: {
    resumo: 'Portabilidade para a iGreen Telecom: falar com quem está insatisfeito com o plano atual em outra operadora. Todo o Brasil.',
    meta: {
      objetivo: 'Conversas no WhatsApp (clique para o WhatsApp)',
      publico: [
        'Brasil · só iPhone (chip virtual, cadastro de longe) · 21 a 60 anos · público amplo (Advantage+) — o Meta não deixa escolher pessoas por operadora; quem filtra é a mensagem do anúncio.'
      ],
      posicionamentos: 'Automáticos',
      textos: [
        'Cansado do seu plano de celular? 📱 Com a portabilidade você muda de operadora e continua com o mesmo número. Compare com a iGreen Telecom pelo WhatsApp, sem compromisso.',
        'Mude de plano, mantenha seu número. Mande uma mensagem e compare seu plano atual com a iGreen Telecom.'
      ],
      titulo: 'Mude de plano. Mantenha seu número.',
      botao: 'Enviar mensagem (WhatsApp)',
      cuidado: 'Não cite TIM, Claro ou Vivo nos textos do anúncio (marcas de terceiros). Só fale em preço se tiver a tabela oficial da iGreen Telecom.',
      verba: 'Aprovado: verba mínima de teste, cerca de R$ 6/dia (o mínimo que o Meta aceita na conta), por 7 dias.'
    },
    google: {
      tipo: 'Rede de Pesquisa · Brasil',
      local: 'Brasil',
      palavras: ['"portabilidade de celular"', '"trocar de operadora"', '"mudar de operadora sem perder o número"', '"plano de celular mais barato"', '"plano de celular barato"', '"plano pós pago barato"', '"portabilidade numérica"', '"melhor plano de celular"'],
      negativas: ['recarga', 'segunda via', '2 via', 'cancelar', 'reclamação', 'anatel', 'consultar portabilidade', 'chip grátis', 'vaga', 'emprego', 'loja'],
      titulos: ['Mude de Plano', 'Mantenha Seu Número', 'iGreen Telecom', 'Compare Pelo WhatsApp', 'Portabilidade Sem Complicação', 'Fale com um Consultor', 'Compare Antes de Trocar'],
      descricoes: ['Troque de operadora e continue com o mesmo número. Compare seu plano com a iGreen.', 'Atendimento pelo WhatsApp. Você compara e só troca se valer a pena.'],
      verba: 'Aprovado: verba mínima de teste, R$ 5/dia; acompanhar o custo por contato na primeira semana.'
    }
  },
  energia: {
    resumo: 'Desconto na conta de luz (cadastro de cliente iGreen Energy). Todo o Brasil, residências e empresas.',
    meta: {
      objetivo: 'Conversas no WhatsApp (clique para o WhatsApp)',
      publico: [
        'Brasil · 25 a 65 anos · público amplo (Advantage+)',
        'Opcional depois: público parecido com quem já virou cliente (lista do CRM)'
      ],
      posicionamentos: 'Automáticos',
      textos: [
        'Quanto dá pra economizar na sua conta de luz? 💡 Mande uma foto da última conta e receba uma análise gratuita do desconto. Sem obra, sem instalar placa, sem investimento.',
        'Sua conta de luz está pesando? Peça uma análise grátis pelo WhatsApp e veja quanto dá pra economizar com a iGreen Energy.'
      ],
      titulo: 'Quanto dá pra economizar na conta de luz?',
      botao: 'Enviar mensagem (WhatsApp)',
      cuidado: 'Não prometa um percentual fixo de desconto: ele depende da distribuidora e do consumo. Use "análise gratuita".',
      verba: 'Aprovado: verba mínima de teste, cerca de R$ 6/dia (o mínimo que o Meta aceita na conta), por 7 dias.'
    },
    google: {
      tipo: 'Rede de Pesquisa · Brasil',
      local: 'Brasil',
      palavras: ['"desconto na conta de luz"', '"conta de luz mais barata"', '"como economizar na conta de luz"', '"energia por assinatura"', '"energia solar por assinatura"', '"energia compartilhada"', '"reduzir conta de energia"', '"energia solar sem instalação"'],
      negativas: ['tarifa social', 'cadúnico', 'cad único', 'baixa renda', 'bolsa família', 'bpc', 'loas', 'idoso', 'segunda via', '2 via', 'religação', 'falta de energia', 'kit', 'placa solar preço', 'instalar placa', 'vaga', 'emprego'],
      titulos: ['Desconto na Conta de Luz', 'Análise Gratuita da Conta', 'Sem Obra e Sem Instalação', 'iGreen Energy', 'Mande Sua Conta de Luz', 'Economize Todo Mês', 'Fale Pelo WhatsApp'],
      descricoes: ['Envie sua última conta de luz e receba uma análise gratuita do desconto possível.', 'Sem obra, sem instalar placa e sem investimento. Atendimento pelo WhatsApp.'],
      verba: 'Aprovado: verba mínima de teste, R$ 5/dia; as negativas evitam pagar por quem procura a Tarifa Social do governo.'
    }
  }
};
