# **Projeto Eritrina BioSignals: Especificação Técnica de Arquitetura, Ingestão, Persistência e Plataforma de Monitoramento (V2)**

Este documento consolida a especificação técnica completa para a plataforma de monitoramento bioelétrico vegetal em tempo real da **Eritrina BioSignals**, abrangendo desde o protocolo de captura e transmissão em campo até o pipeline de extração de features, inferência por machine learning, persistência em arquitetura lakehouse e a especificação detalhada da experiência do usuário (UX/UI) para o produtor rural.

## **1\. Visão Geral do Sistema**

O objetivo do projeto é capturar o eletroma vegetal contínuo diretamente nas plantas, transmitindo dados em blocos de alta frequência (100 Hz durante 60 segundos \= 6.000 pontos por pacote) juntamente com parâmetros ambientais (umidade do solo, umidade do ar, índice UV, temperatura e nível de bateria). No servidor, ocorre a descompactação, extração de descritores no domínio do tempo, frequência e dinâmica não-linear, inferência via modelos de classificação e disponibilização instantânea dos diagnósticos (estresse hídrico, ataque fúngico, anomalias e estado basal) por meio de um sistema semafórico intuitivo na interface web.

## **2\. Protocolo de Transmissão e Formato do Payload**

Para maximizar a eficiência energética e a taxa de transferência em redes de campo (2G/3G/4G/LoRa/Wi-Fi), a transmissão adota a serialização binária via **Protocol Buffers (Protobuf)** com suporte a fallback em JSON.

### **2.1. Definição do Protobuf (sensor\_payload.proto)**

`syntax = "proto3";`

`package eretrina.biosignals;`

`message TelemetryData {`  
  `float soil_moisture = 1;  // Umidade do solo (%)`  
  `float air_humidity = 2;   // Umidade relativa do ar (%)`  
  `float uv_index = 3;       // Índice UV`  
  `float temperature = 4;    // Temperatura ambiente (°C)`  
  `float battery_level = 5;  // Nível da bateria do hardware (%)`  
`}`

`message MinuteCapturePacket {`  
  `string sensor_id = 1;          // MAC Address ou identificador único do hardware`  
  `string producer_id = 2;        // UUID do produtor rural proprietário`  
  `int32 species_id = 3;          // ID cadastrado da espécie botânica`  
  `int64 timestamp_start = 4;     // Unix Timestamp (ms) do início da janela de 1 min`  
    
  `int32 sampling_rate_hz = 5;    // Taxa de amostragem (padrão: 100 Hz)`  
  `int32 total_samples = 6;       // Quantidade de amostras (padrão: 6000)`  
    
  `TelemetryData telemetry = 7;   // Sensores ambientais acoplados`  
  `repeated float raw_signal = 8 [json_name = "raw_signal"]; // 6000 amostras em microvolts (uV)`  
`}`

`message IngestionResponse {`  
  `bool success = 1;`  
  `string message = 2;`  
  `int64 processed_timestamp = 3;`  
  `string alert_level = 4;        // "GREEN", "YELLOW", "RED"`  
  `string prediction_class = 5;   // "HEALTHY", "WATER_STRESS", "FUNGAL_ATTACK", "ANOMALY"`  
  `float confidence = 6;`  
`}`

## **3\. Pipeline de Processamento, Extração de Features e Inferência**

O fluxo de processamento é desacoplado por meio de uma fila assíncrona (Celery \+ Redis) orquestrada por uma API de alta vazão em FastAPI.

| Categoria | Métricas & Features | Descrição Fisiológica   |
| :---- | :---- | :---- |
| **Estatísticas Temporais** | Média, Desvio Padrão, Variância, Assimetria, Curtose, RMS, Pico a Pico | Identificação de desvios no potencial elétrico basal e oscilações abruptas. |
| **Derivada e Dispersão** | Diff RMS, Diff Std, Dispersão Temporal de Features (TDAF) | Sensibilidade a transientes eletrofisiológicos e alterações no ritmo de propagação. |
| **Espectro de Frequência (PSD)** | Potência Total, VLF (0.1-1Hz), LF (1-5Hz), MF (5-20Hz), HF (20-50Hz) | Mapeamento de bandas espectrais associadas a respostas lentas e rápidas da planta. |
| **Contexto Ambiental** | Umidade do solo, umidade do ar, UV, temperatura | Normalização dos sinais contra variações circadianas e estresses abióticos externos. |

### **3.1. Classes do Modelo e Níveis Semafóricos**

> * **GREEN (Verde \- Normal):** Estado fisiológico basal / saudável (HEALTHY).  
> * **YELLOW (Amarelo \- Atenção):** Início de déficit hídrico ou anomalia fisiológica incipiente (WATER\_STRESS / ANOMALY).  
> * **RED (Vermelho \- Crítico):** Ataque fúngico ativo detectado ou estresse hídrico severo (FUNGAL\_ATTACK).

## **4\. Modelagem de Dados Centrada no Ativo (Data Lakehouse & TimescaleDB)**

Os dados brutos e derivados são estruturados no PostgreSQL / TimescaleDB / PostGIS para garantir flexibilidade analítica, re-treinamento retroativo de modelos e correlações espaciais futuras.

| Camada | Tabela / Estrutura | Finalidade e Comportamento   |
| :---- | :---- | :---- |
| **Bronze (Raw)** | raw\_signal\_captures | Armazenamento imutável dos 6.000 pontos por minuto em binário compactado (zlib/bytea) e hash SHA-256 para auditoria científica. Permite reprocessamento histórico infinito com novos algoritmos. |
| **Silver (Features)** | signal\_feature\_extractions | Features lineares, espectrais e não-lineares calculadas, versionadas pelo identificador do pipeline (ex: pipeline\_version: "tdaf\_v2.0"). |
| **Gold (Analytics & ML)** | model\_inferences | Previsões dos modelos, níveis de alerta, probabilidades e métricas de acurácia em tempo real. |
| **Contexto & Ground Truth** | farms, plots, plant\_entities, sensor\_deployments, agronomic\_events | Georreferenciamento PostGIS de talhões, rastreabilidade de posição de eletrodos em órgãos da planta e registro de eventos de campo por agrônomos para calibração. |

## **5\. Notificação em Tempo Real e Arquitetura de Comunicação**

A comunicação instantânea com a interface do produtor segue a arquitetura orientada a eventos:

> 1. O sensor envia o pacote para o endpoint /v1/ingest/signal da API FastAPI.  
> 2. O payload é enfileirado no Redis e processado por workers Celery.  
> 3. Após o cálculo das features, persistência nas hypertables e inferência, o worker publica um evento no Redis Pub/Sub no canal producer\_stream:{producer\_id}.  
> 4. O túnel WebSocket ativo no endpoint /ws/producers/{producer\_id} entrega o resultado instantaneamente ao navegador do produtor rural.

## **6\. Arquitetura Detalhada de UI/UX do Produtor Rural**

A interface foi projetada sob o conceito de **Design de Ação Rápida** (Glanceable UI) para o ambiente agro, combinando visualização ultra-simplificada para decisões no campo com uma área de diagnóstico profundo para análises de manejo.

### **6.1. Princípios Fundamentais de Design**

> * **Cognição Imediata (Regra dos 3 Segundos):** O produtor deve entender o estado geral da lavoura em até 3 segundos sem precisar interpretar gráficos complexos na tela inicial.  
> * **Resistência à Luz Solar e Condições de Campo:** Alto contraste cromático, fontes legíveis e botões com área de toque mínima de 48x48px (compatíveis com uso sob luz solar direta e luvas).  
> * **Feedback Visual Semafórico Universal:** Associação imediata de cor, ícone temático e recomendação de manejo direta (ex: "Irrigar Talhão 2").

### **6.2. Camada 1: Visão Minimalista (Operacional / "Semáforo")**

A tela principal exibida após o login apresenta uma síntese executiva de toda a propriedade:

> * **Barra de Saúde Global (Header):** Indicador com percentual de plantas sadias (ex: 94% em Equilíbrio), contagem de sensores ativos e total de alertas pendentes.  
> * **Filtro Rápido por Talhão:** Abas largas para alternar entre talhões (ex: "Talhão 01 \- Soja", "Talhão 02 \- Milho").  
> * **Cards Semafóricos Grandes de Sensores:**  
  * **Status Verde (Ícone Folha / Check):** Estado Fisiológico Basal. Mensagem: "Planta em equilíbrio".  
  * **Status Amarelo (Ícone Gota d'Água / Termômetro):** Estresse Hídrico Inicial ou Térmico. Mensagem: "Déficit hídrico detectado \- Verificar irrigação".  
  * **Status Vermelho (Ícone Alerta de Fungo / Patógeno):** Padrão de ataque fúngico ou estresse severo. Mensagem: "Alerta fitopatológico \- Inspecionar folíolos".  
  * **Informações Secundárias no Card:** Espécie/Cultivar, ID do Sensor, Nível de Bateria (com ícone) e indicador de tempo ("Atualizado há 15s").  
  * **Ação de Toque Único:** Clique no card abre imediatamente a Visão Analítica daquela planta.

### **6.3. Camada 2: Visão Analítica e Detalhada (Deep Dive)**

Painel acessado ao selecionar um sensor específico ou alternar para o modo analítico:

> * **Linha do Tempo Fisiológica (24h / 7 dias):** Gráfico em barras horizontais coloridas demonstrando a transição de estados da planta ao longo do dia, permitindo identificar o momento exato em que o estresse iniciou.  
> * **Monitor de Telemetria Multivariável:** Gráficos temporais correlacionando a resposta eletrofisiológica com as variáveis ambientais (Umidade do Solo, Umidade do Ar, Índice UV e Temperatura).  
> * **Visualizador do Eletroma (Série de 1 Minuto):** Gráfico interativo com pan/zoom das 6.000 amostras brutas a 100 Hz e espectro de frequências (PSD), voltado para consultores agronômicos e pesquisadores.  
> * **Histórico de Intervenções e Anotações:** Botão flutuante para registrar manejos locais (ex: "Irrigação ligada", "Fungicida aplicado"), salvando o evento diretamente na tabela agronomic\_events para servir de ground truth.

### **6.4. Fluxo de Onboarding e Gestão de Novos Sensores**

O cadastro de um novo sensor no campo foi reduzido a 3 passos executáveis pelo próprio produtor via smartphone:

> 1. **Leitura do QR Code:** A câmera do celular lê o código impresso na carcaça do hardware (ESP32/ADC), preenchendo automaticamente o device\_id e parâmetros de calibração.  
> 2. **Identificação Agronômica:** Seleção rápida em lista suspensa do Talhão, Espécie Botânica (ex: Soja, Milho, Videira) e posição anatômica do eletrodo.  
> 3. **Teste de Sinal em Tempo Real:** A interface exibe uma verificação de impedância e integridade do sinal durante 30 segundos, confirmando o sucesso da instalação com um semáforo verde antes do fechamento da caixa.

Aqui está a seção estruturada e formatada para você adicionar diretamente à documentação do projeto:

## **7\. Arquitetura do Banco de Dados e Servidor: Prontidão para Análises Futuras (Lakehouse & Batch Replay)**

Para garantir que a infraestrutura da **Eritrina BioSignals** funcione como um ativo de longo prazo, a arquitetura soluciona o desafio de acomodar novos métodos matemáticos, biológicos e modelos de IA que ainda não foram concebidos, sem perda do histórico capturado.

### **7.1. Modelo Lakehouse em Três Camadas Lógicas**

\[Hardware 100 Hz\] ──► Ingestion API  
                           │  
                           ▼  
┌────────────────────────────────────────────────────────┐  
│ CAMADA BRONZE (Imutável / Raw Data Lake)               │  
│ \- Sinal bruto de 6.000 pontos em binário compactado    │  
│ \- Hash SHA-256 e metadados brutos de telemetria        │  
└──────────────────────────┬─────────────────────────────┘  
                           │  
                           ├─────────────────────────────┐  
                           ▼                             ▼  
┌──────────────────────────────────────┐   ┌─────────────────────────────┐  
│ CAMADA SILVER (Features Versionadas) │   │ WORKERS DE REPROCESSAMENTO  │  
│ \- Extrações tabulares (TDAF, PSD)    │   │ EM LOTE (Batch Replay)      │  
│ \- Tagged por pipeline\_version        │◄──┤ Execução de novos modelos   │  
└──────────────────┬───────────────────┘   └─────────────────────────────┘  
                   │  
                   ▼  
┌──────────────────────────────────────┐  
│ CAMADA GOLD (Inferências & Negócio)  │  
│ \- Diagnósticos e alertas validados   │  
│ \- Consumo pela interface web         │  
└──────────────────────────────────────┘

1. **Camada Bronze (Imutabilidade e Reprodutibilidade Científica):**  
2. 

   * O sinal elétrico original de 100 Hz nunca é descartado ou alterado após a ingestão.  
   *   
   * Armazenamento dos 6.000 pontos por minuto compactados via bytea (*zlib/blosc*) no TimescaleDB ou persistidos em arquivos colunares Apache Parquet em Object Storage (S3/MinIO).  
   *   
   * Cada pacote recebe uma assinatura SHA-256 para auditoria e rastreabilidade científica.  
   *   
3. **Camada Silver (Features Desacopladas e Versionadas):**  
4. 

   * As features não dependem de colunas relacionais estáticas.  
   *   
   * Cada extração é identificada pela tag do algoritmo (ex: pipeline\_version: "tdaf\_v1.0", pipeline\_version: "wavelet\_morlet\_v2.4"), permitindo que múltiplos extratores coexistam sobre a mesma série temporal original.  
   *   
5. **Camada Gold (Inferências, Alertas e Ground Truth):**  
6. 

   * Consolidação das predições do modelo de ML em produção, probabilidades de classe e níveis semafóricos.  
   *   
   * Cruzamento direto com anotações de campo de agrônomos (irrigação, adubação, sintomas visuais) para validação supervisionada.  
   * 

### **7.2. Desacoplamento Espaço-Temporal das Entidades**

* **Hardware vs. Entidade Biológica:** O dispositivo físico (device\_id) não se confunde com o organismo monitorado (plant\_id). A tabela de relacionamento sensor\_deployments mantém o ciclo de vida: qual sonda esteve conectada a qual órgão da planta (ex: *pecíolo da 3ª folha*), com que tipo de metal (*Ag/AgCl*, *platina*) e em qual intervalo de datas.  
*   
* **Geometrias Nativas (PostGIS):** Fazendas, talhões e plantas individuais são registrados como geometrias vetoriais reais (Polygon e Point em EPSG:4326), viabilizando o cruzamento bioelétrico futuro com índices de satélite (NDVI/EVI), zonas de manejo e condutividade do solo.  
*   
* **Metadados em JSONB Indexado:** Parâmetros contextuais agronômicos e features não lineares experimentais utilizam campos JSONB com índices GIN, dispensando migrações destrutivas de schema (ALTER TABLE) para novos experimentos.  
* 

### **7.3. Dinâmica de Execução do Servidor: Real-time Stream vs. Batch Replay**

* **Pipeline de Tempo Real (Real-time Stream):**  
* 

  * Recebe o pacote binário do sensor a cada minuto via Protobuf.  
  *   
  * Persiste o array bruto na Camada Bronze.  
  *   
  * Executa o pipeline padrão ativo de extração de features e grava na Camada Silver.  
  *   
  * Executa o modelo de ML atual, grava na Camada Gold e publica o alerta semafórico via WebSocket para o produtor rural.  
  *   
* **Pipeline de Reprocessamento Retroativo (Batch Replay):**  
* 

  * Ao desenvolver um novo algoritmo ou descritor matemático, workers secundários leem o histórico bruto da Camada Bronze em lotes sem interferir na ingestão ao vivo.  
  *   
  * As novas features são salvas na Camada Silver sob uma nova versão de pipeline.  
  *   
  * Permite o treinamento de redes neurais profundas (1D-CNNs, Transformers) aplicadas diretamente aos arrays brutos de safras passadas.

### **7.4. Matriz de Prontidão da Infraestrutura**

| Cenário Futuro | Comportamento da Arquitetura |
| :---- | :---- |
| **Novos Descritores Matemáticos** | Sinal bruto de 100 Hz preservado na Camada Bronze para reprocessamento em lote. |
| **Treinamento de Deep Learning (Série Bruta)** | Acesso direto aos arrays descompactados da Camada Bronze sem passar por extração manual de features. |
| **Integração com Sensoriamento Remoto** | Cruzamento espacial PostGIS com imagens de satélite e mapas de produtividade. |
| **Novos Sensores de Campo (ex: fluxo de seiva)** | Expansão de variáveis via campos JSONB sem necessidade de parada de banco. |

