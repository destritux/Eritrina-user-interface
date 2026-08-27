# Eritrina BioSignals - Interface do Usuario e Simulador

Plataforma interativa de monitoramento bioeletrico vegetal e simulador de interface em tempo real para a Eritrina BioSignals.

## Funcionalidades da Interface

- **Visao Operacional Semaphorica (Camada 1)**:
  - Barra de Saude Global com metricas em tempo real (equilibrio fisiologico, sensores ativos, alertas pendentes).
  - Filtro por talhoes cadastrados (Soja, Milho, Videira, Cafe).
  - Cards semaforicos com regra dos 3 segundos (Normal / Atencao / Critico) e recomendacao direta de manejo.
  - Modo Foco com Efeito Cortina para recolhimento do painel superior.

- **Visao Analitica Deep Dive (Camada 2)**:
  - Linha do tempo fisiologica de 24 horas.
  - Visualizador interativo do sinal bruto a 100 Hz (6.000 amostras por minuto) em microvolts (uV) com controle de Zoom e Pan.
  - Decomposicao espectral em bandas PSD (VLF 0.1-1.0 Hz, LF 1.0-5.0 Hz, MF 5.0-20.0 Hz, HF 20.0-50.0 Hz).
  - Monitor de telemetria multivariavel (Umidade do Solo, Umidade do Ar, Temperatura, Indice UV).
  - Registro de eventos de campo e ground truth agronomico.

- **Assistente de Instalacao e Onboarding**:
  - Simulador de leitura de QR Code em 3 etapas com teste de impedancia e integridade eletrica do sinal.

- **Controle de Simulacao**:
  - Injecao de cenarios (Fisiologia Padrao, Deficit Hidrico, Ataque Fungico, Anomalia de Eletrodo).
  - Velocidade ajustavel (1x, 2x, 5x) e transmissao manual de pacotes.
  - Alternancia de temas (Padrao Campo, Alto Contraste para Luz Solar, Escuro de Laboratorio).

## Estrutura do Projeto

```
.
├── index.html                                        # Ponto de entrada da interface web
├── css/
│   └── styles.css                                    # Estilos e temas de alto contraste
├── js/
│   ├── app.js                                        # Controlador da aplicacao e eventos
│   ├── charts.js                                     # Renderizadores Canvas 2D de alta performance
│   └── simulator_engine.js                           # Motor de sintese de biosinais e extracao de features
├── imagens/
│   ├── logo.jpeg                                     # Logotipo oficial Eritrina BioSignals
│   └── planta_vermelha.png                           # Elemento transparente da flor vermelha
├── server.py                                         # Servidor HTTP local em Python
├── Eritrina BioSignals - Especificação Técnica do Projeto V2.md # Especificacao tecnica completa
└── README.md
```

## Execucao Local

Execute o servidor local integrado:

```bash
python3 server.py
```

Acesse no navegador: `http://localhost:8000`

Tambem e possivel abrir o arquivo `index.html` diretamente em qualquer navegador moderno.

## Hospedagem no GitHub Pages

Este projeto esta estruturado como uma aplicacao estatica e pode ser hospedado diretamente no GitHub Pages:

1. No repositorio do GitHub, acesse **Settings** > **Pages**.
2. Em **Build and deployment** > **Source**, selecione **Deploy from a branch**.
3. Selecione a branch `main` e a pasta `/ (root)`.
4. Clique em **Save**. A aplicacao estara disponivel publicamente na URL fornecida pelo GitHub.
