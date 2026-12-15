# Elisbella — site de agendamento

Site onde a cliente escolhe o serviço, o dia e o horário livre, agenda sozinha
e confirma no WhatsApp da Elisangela. Na **Área da Elisangela** (login com email
e senha) ela vê a agenda, cancela agendamento, bloqueia folgas e edita
serviços, preços, durações e horários.

Stack: React + TypeScript + Vite + Supabase, publicado na Vercel
(mesmo caminho do LínguaViva).

## Regras de horário que já estão no código

- Segunda a quinta: 9h às 20h
- Sexta: 9h até o pôr do sol (padrão 18h50, editável na Área da Elisangela)
- Sábado: só depois do pôr do sol, até 20h
- Domingo: 10h às 20h
- Almoço bloqueado (padrão 12h às 13h, editável)
- Horários de 30 em 30 minutos; a duração do serviço ocupa a agenda
  (ex.: soft gel de 1h30 bloqueia 3 blocos), então horário ocupado
  não aparece para outra cliente. O banco também trava conflito.

Preço vazio aparece como **“consultar”** até ela definir os preços.

---

## Passo 1 — Criar o projeto no Supabase

1. Entre em https://supabase.com e faça login.
2. Clique em **New project**, dê um nome (ex.: `elisbella`), crie uma senha
   do banco e guarde essa senha num lugar seguro.
3. Espere o projeto terminar de criar (leva um ou dois minutos).

## Passo 2 — Criar as tabelas

1. No menu do projeto, clique em **SQL Editor**.
2. Abra o arquivo `supabase/schema.sql` deste projeto, copie tudo.
3. Cole no SQL Editor e clique em **Run**.
4. Deve aparecer “Success”. Isso cria as tabelas, as regras de segurança
   e já cadastra os 7 serviços e os horários padrão.

## Passo 3 — Criar o login da Elisangela

É esse login que ela usa na **Área da Elisangela** para ver os agendamentos.

1. No menu do Supabase, clique em **Authentication** → **Users**.
2. Clique em **Add user** → **Create new user**.
3. Coloque o email dela e uma senha, e marque **Auto Confirm User**.
4. Clique em **Create user**. Pronto: ela entra no site com esse email e senha.
5. **Feche o cadastro público** (não pule este passo): em
   **Authentication** → **Providers** → **Email**, desabilite
   **“Allow new users to sign up”** e salve. Assim ninguém de fora
   consegue criar conta sozinho e só o usuário dela existe.

> Importante: qualquer usuário logado tem acesso total à agenda.
> Crie só o usuário dela e mantenha o cadastro público fechado
> (passo 5 acima).

## Passo 4 — Pegar a URL e a chave do projeto

1. No Supabase, vá em **Settings** (engrenagem) → **API**.
2. Copie a **Project URL** e a chave **anon public**.
3. Nunca use a chave **service_role** no site. Só a **anon public**.

## Passo 5 — Rodar no seu computador

Na pasta do projeto:

```bash
cp .env.example .env
```

Abra o arquivo `.env` e cole a URL e a chave do passo 4:

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=cole-aqui-a-anon-key
```

Depois:

```bash
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (geralmente http://localhost:5173).
Faça um agendamento de teste e confira se o horário some da grade.
Depois entre na **Área da Elisangela** com o login do passo 3 e veja
o agendamento na agenda.

> Sem o `.env`, o site abre em modo demonstração: mostra tudo, mas não
> salva agendamento de verdade.

## Passo 6 — Subir para o GitHub

1. Crie um repositório novo no GitHub (ex.: `elisbella-agendamento`),
   sem README, para não dar conflito.
2. Na pasta do projeto:

```bash
git init
git add .
git commit -m "Site de agendamento Elisbella"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/elisbella-agendamento.git
git push -u origin main
```

O arquivo `.env` não sobe (ele está no `.gitignore`) — é assim mesmo,
as chaves vão direto na Vercel no próximo passo.

## Passo 7 — Publicar na Vercel

1. Entre em https://vercel.com com sua conta do GitHub.
2. Clique em **Add New** → **Project** e importe o repositório
   `elisbella-agendamento`.
3. Antes de clicar em **Deploy**, abra **Environment Variables** e cadastre:
   - `VITE_SUPABASE_URL` = a Project URL do passo 4
   - `VITE_SUPABASE_ANON_KEY` = a chave anon public do passo 4
4. Clique em **Deploy** e espere terminar.
5. A Vercel mostra o link do site (ex.: `elisbella-agendamento.vercel.app`).
   É esse link que vai para as clientes e para a Elisangela.

Toda vez que você der `git push`, a Vercel publica a versão nova sozinha.

## Depois de publicar

- [ ] Fazer um agendamento de teste pelo celular e confirmar no WhatsApp
- [ ] Entrar na Área da Elisangela pelo celular dela e cancelar o teste
- [ ] Quando ela definir os preços, cadastrar na Área da Elisangela
- [ ] Ajustar o pôr do sol conforme o mês (ele muda ao longo do ano)
- [ ] Colocar o link na bio do Instagram/WhatsApp dela

## Estrutura do projeto

```
src/
  App.tsx            telas: agendamento + Área da Elisangela
  index.css          visual (celular primeiro)
  lib/
    supabase.ts      conexão com o Supabase (variáveis de ambiente)
    horarios.ts      regras de horário e cálculo dos horários livres
    tipos.ts         tipos e dados padrão de demonstração
supabase/
  schema.sql         tabelas, segurança (RLS) e serviços iniciais
```
