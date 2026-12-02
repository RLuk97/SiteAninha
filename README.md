# Loja da Eliane

Catálogo responsivo de produtos de beleza Natura, Avon e O Boticário. O cliente pode pesquisar e filtrar os produtos, montar um carrinho e enviar o pedido para o WhatsApp da loja.

## Funcionalidades

- Catálogo responsivo, com busca e ordenação alfabética.
- Filtros combináveis por categoria e marca.
- Detalhes do produto, preço, disponibilidade e quantidade em estoque.
- Carrinho salvo no navegador.
- Área administrativa para cadastrar, editar e remover produtos.
- Imagens de produtos armazenadas em uma loja pública do Vercel Blob.
- Checkout via WhatsApp com produtos, quantidades, valores, endereço e forma de pagamento.
- Consulta de CEP pelo ViaCEP para sugerir o endereço.
- Link do endereço no Google Maps e opção de incluir a localização atual, somente após autorização do cliente.

## Tecnologias e serviços

- Frontend: HTML, CSS e JavaScript sem framework.
- Hospedagem e funções de API: Vercel.
- Banco de dados do catálogo: Neon Serverless (PostgreSQL).
- Armazenamento de imagens enviadas: Vercel Blob.
- Consulta de CEP: API pública do ViaCEP.
- Pedidos: link do WhatsApp com mensagem preenchida.

## Estrutura do projeto

```text
api/
  auth/login.js       Validação das credenciais administrativas
  catalog.js          Endpoint legado para catálogo em Blob
  products.js         API atual do catálogo persistido no Neon
  products/[id].js    Endpoint legado de produto individual
  upload.js           Envio de imagem ao Vercel Blob
backend/
  app.py              Backend Flask legado, não usado pela implantação Vercel
  requirements.txt    Dependências do backend Flask legado
frontend/
  index.html          Página e formulários da loja
  css/style.css       Estilos responsivos
  js/app.js           Catálogo, filtros, carrinho, checkout e administração
  js/data.js          Produtos iniciais e configurações do frontend
  images/             Fotos locais usadas pela loja
frontend/assets/images/
                      Ilustrações locais dos produtos Aquavibe
package.json          Dependências Node e comando de desenvolvimento
vercel.json           Regras de roteamento da Vercel
```

As rotas `api/catalog.js`, `api/products/[id].js` e o backend em `backend/` são compatibilidade/legado. O frontend atual usa `api/products.js`, `api/upload.js` e `api/auth/login.js`.

## Executar localmente

### Prévia visual estática

Para apenas abrir o site sem configurar banco de dados ou serviços:

```powershell
python -m http.server 8000 --directory .\frontend
```

Acesse `http://localhost:8000`. Nessa prévia, o catálogo usa os produtos padrão ou os dados locais do navegador. As APIs do Vercel não estarão disponíveis; portanto, alterações administrativas não serão persistidas no banco e o upload permanente de imagens não funcionará.

### Aplicação completa com as APIs

1. Instale o Node.js e o Vercel CLI. Se necessário, instale o CLI:

   ```powershell
   npm install --global vercel
   ```

2. Na raiz do projeto, instale as dependências:

   ```powershell
   npm install
   ```

3. Configure as variáveis de ambiente de desenvolvimento em `.env.local` (ou obtenha-as com `vercel env pull .env.local` após vincular o projeto):

   ```text
   DATABASE_URL=...
   BLOB_READ_WRITE_TOKEN=...
   ADMIN_USER=...
   ADMIN_PASS=...
   ```

   Use os valores dos serviços Neon e Vercel do próprio projeto. Não coloque credenciais no código nem as envie ao GitHub.

4. Inicie o ambiente local:

   ```powershell
   npm run dev
   ```

5. Abra a URL local apresentada pelo Vercel CLI, normalmente `http://localhost:3000`.

O arquivo `.env.local` não deve ser versionado. Arquivos `.env.*` são ignorados pelo `.gitignore` (com exceção de um eventual `.env.example`).

## Variáveis de ambiente

| Variável | Serviço/uso |
| --- | --- |
| `DATABASE_URL` | String de conexão do banco Neon usado por `/api/products`. |
| `BLOB_READ_WRITE_TOKEN` | Token de leitura e gravação criado ao conectar uma loja Vercel Blob. Necessário para o upload de imagens. |
| `ADMIN_USER` | Usuário conferido pelo endpoint de login. |
| `ADMIN_PASS` | Senha conferida pelo endpoint de login. |

Na Vercel, configure as variáveis no projeto e nos ambientes necessários (Development, Preview e Production). Para as imagens do catálogo serem acessíveis aos clientes, a loja Blob deve permitir acesso público de leitura e estar conectada ao projeto. Depois de alterar variáveis na Vercel, faça um redeploy.

## APIs usadas pelo frontend

| Método e rota | Finalidade |
| --- | --- |
| `GET /api/products` | Lista os produtos persistidos no Neon; inicializa o catálogo padrão quando o banco ainda está vazio. |
| `POST /api/products` | Cadastra um produto. |
| `PUT /api/products?id=<id>` | Atualiza um produto existente. |
| `DELETE /api/products?id=<id>` | Remove um produto. |
| `POST /api/upload?filename=<nome>` | Recebe o arquivo binário e retorna a URL pública do Vercel Blob. Envie o tipo do arquivo no cabeçalho `Content-Type`. |
| `POST /api/auth/login` | Confere usuário e senha usando `ADMIN_USER` e `ADMIN_PASS` quando definidos. |

O frontend aguarda o upload da imagem antes de salvar o produto. Se o upload falhar enquanto houver conexão, o produto não é salvo com uma imagem antiga por engano. A prévia de imagem local não substitui o armazenamento permanente.

## Fluxo do catálogo e do pedido

1. Ao abrir a loja, o frontend tenta carregar `/api/products`.
2. Se a API estiver indisponível, usa os produtos padrão e o cache local do navegador como alternativa de visualização.
3. O cliente pode filtrar por marca/categoria e pesquisar pelo nome ou descrição.
4. O carrinho fica no `localStorage` do navegador; não é compartilhado entre dispositivos.
5. No checkout, o CEP pode preencher rua, bairro e cidade. O cliente confirma o endereço e informa o número.
6. O botão de localização solicita permissão do navegador. Se o cliente negar ou a localização não estiver disponível, o endereço continua sendo enviado normalmente.
7. Ao finalizar, o site monta a mensagem do pedido e abre o WhatsApp. O pedido só é confirmado depois da conversa com a loja.

## Administração e segurança

O acesso administrativo fica no próprio site, pelo botão **Área Admin**. Produtos, preços, estoque, marca, categoria e imagem são editados ali.

**Importante:** o estado `admin_auth` salvo no navegador é apenas uma indicação visual de login, e as rotas de criação, atualização e remoção em `/api/products` atualmente não validam uma sessão administrativa. Não trate a área administrativa como protegida contra alterações externas até que a autenticação seja aplicada também no servidor. Definir `ADMIN_USER` e `ADMIN_PASS` altera a validação do login, mas, sozinho, não protege as rotas de escrita.

## Publicação

O projeto é publicado na Vercel a partir da branch `main` do GitHub. Após enviar um commit:

1. A Vercel inicia a implantação automaticamente.
2. Em **Deployments**, aguarde a implantação de produção ficar **Ready**.
3. Se a alteração depender de uma variável de ambiente recém-configurada, faça **Redeploy** da implantação para aplicá-la.

## Observações

- Os produtos iniciais e as configurações de entrega e WhatsApp ficam em `frontend/js/data.js`; o catálogo persistente usado em produção fica no banco Neon.
- O filtro aceita as marcas Natura, Avon e O Boticário. Os produtos de O Boticário devem ser cadastrados pela área administrativa; não há itens dessa marca na lista inicial de produtos.
- O CEP é consultado no ViaCEP. A localização precisa do aparelho depende de permissão do cliente e de contexto seguro (HTTPS ou `localhost`).
- Não adicione senhas, tokens, strings de conexão ou dados pessoais de clientes aos arquivos versionados.
