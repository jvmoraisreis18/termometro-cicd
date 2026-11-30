# Termômetro API

Microsserviço HTTP em Node.js 22 que converte temperaturas entre Celsius, Fahrenheit e Kelvin. A API é stateless e usa apenas módulos nativos do Node.js.

## API e testes locais

```bash
npm test
npm start
```

Em outro terminal:

```bash
curl -fsS http://localhost:3000/healthz
curl -fsS 'http://localhost:3000/convert?value=100&from=c&to=f'
```

A primeira chamada retorna `{"status":"ok"}`. A segunda retorna `{"value":100,"from":"c","to":"f","result":212}`. Use `c`, `f` ou `k` para selecionar as escalas. A API responde com HTTP 400 para entradas inválidas, 404 para rotas desconhecidas e 405 para métodos diferentes de GET nas rotas conhecidas. Configure `PORT` para mudar a porta padrão 3000.

## Pipeline de CI/CD

O [workflow](.github/workflows/ci-cd.yml) roda em pull requests, pushes para `main` e por acionamento manual na aba **Actions** do GitHub. Cada etapa depende da anterior.

| Etapa | O que acontece |
| --- | --- |
| Teste | `npm test` verifica as rotas, as conversões, a validação e as respostas de erro. |
| Build | Docker constrói a imagem com a tag `termometro:<SHA do commit>`. O workflow exporta a imagem e guarda o arquivo `image.tar` no artefato `imagem-docker` por sete dias. |
| Deploy | Os jobs de Kubernetes e Nomad baixam e restauram o mesmo artefato. Cada job publica a API em um ambiente efêmero e confirma por HTTP que a aplicação está saudável e converte 100 °C em 212 °F. |

O deploy de demonstração usa os runners hospedados pelo GitHub. Cada execução provisiona um cluster kind e um agente Nomad de desenvolvimento, em runners separados. Os ambientes são descartados ao fim dos jobs. Para ver as evidências de execução, abra os logs de **Teste**, **Build**, **Deploy (Kubernetes)** e **Deploy (Nomad)** na aba **Actions**.

## Reproduzir os deploys localmente

Construa a imagem em uma máquina com Docker e faça a reprodução a partir da raiz do projeto:

```bash
docker build --tag termometro:local .
```

### Kubernetes

Requer Docker, kind e kubectl. O [Deployment](k8s/deployment.yaml) define duas réplicas e sondas HTTP para prontidão e saúde. O [Service](k8s/service.yaml) expõe a porta 80 dentro do cluster e encaminha as requisições à porta HTTP da aplicação.

```bash
kind create cluster --name termometro
kind load docker-image termometro:local --name termometro
kubectl config use-context kind-termometro
bash scripts/deploy-k8s.sh termometro:local
```

O script espera pelo rollout e abre um encaminhamento temporário na porta local 18081 para testar o serviço. Para remover o cluster ao fim da demonstração, execute `kind delete cluster --name termometro`.

### Nomad

Requer Linux, Docker e Nomad. O [job](nomad/termometro.nomad.hcl) aceita a imagem como variável, usa a rede do host na porta 18080 e registra um serviço com verificação HTTP.

Em um terminal:

```bash
sudo nomad agent -dev -bind=127.0.0.1
```

Em outro terminal:

```bash
nomad job validate -var='image=termometro:local' nomad/termometro.nomad.hcl
nomad job run -var='image=termometro:local' nomad/termometro.nomad.hcl
nomad job status termometro
bash scripts/smoke.sh http://127.0.0.1:18080
```

Encerre o agente de desenvolvimento com Ctrl+C ao fim da demonstração.
