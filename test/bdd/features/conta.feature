# language: pt
Funcionalidade: Conta do usuário
  Como pessoa que usa o FIAP X
  Quero criar minha conta, entrar e poder excluí-la
  Para enviar vídeos com segurança e apagar meus dados quando quiser

  Cenário: Cadastro e login
    Dado que não existe conta com o e-mail "maria@exemplo.com"
    Quando me cadastro como "Maria Silva" com o e-mail " Maria@Exemplo.com " e a senha "segredo123"
    E entro com o e-mail "maria@exemplo.com" e a senha "segredo123"
    Então meus dados mostram o nome "Maria Silva" e o e-mail "maria@exemplo.com"

  Cenário: Exclusão de conta
    Dado que tenho uma conta e estou autenticado
    Quando excluo minha conta
    Então minha conta não existe mais
    E o evento UsuarioExcluido com o meu id fica registrado para publicação
