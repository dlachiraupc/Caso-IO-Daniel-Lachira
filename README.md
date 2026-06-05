# IO Neobanco — Card Issuance System

Sistema de emisión de tarjetas bancarias basado en arquitectura de eventos
con Apache Kafka. Dos microservicios desacoplados comunicados vía Kafka.

## Arquitectura

- card-issuer: API REST que recibe solicitudes y publica eventos
- card-processor: Consumer Kafka que procesa y emite tarjetas
- Tópicos: io.card.requested.v1 · io.cards.issued.v1 · io.card.requested.v1.dlq

## Requisitos previos

- Node.js >= 20
- Docker Desktop corriendo

## Ejecución

### 1. Levantar Kafka
```bash
docker compose up -d
```

### 2. Instalar y correr card-issuer (terminal 1)
```bash
cd card-issuer
npm install
npm run dev
```

### 3. Instalar y correr card-processor (terminal 2)
```bash
cd card-processor
npm install
npm run dev
```

## Pruebas

### Solicitud normal (happy path)
```bash
curl -X POST http://localhost:3000/cards/issue \
  -H "Content-Type: application/json" \
  -d '{
    "documentType": "DNI",
    "documentNumber": "12345678",
    "email": "daniel@io.pe",
    "age": 28,
    "cardType": "VISA",
    "currency": "PEN",
    "forceError": false
  }'
```

### Forzar error y probar DLQ
```bash
curl -X POST http://localhost:3000/cards/issue \
  -H "Content-Type: application/json" \
  -d '{
    "documentType": "DNI",
    "documentNumber": "87654321",
    "email": "error@io.pe",
    "age": 25,
    "cardType": "VISA",
    "currency": "USD",
    "forceError": true
  }'
```

### Health check
```bash
curl http://localhost:3000/health
```

### Probar cliente duplicado (debe responder 409)
```bash
curl -X POST http://localhost:3000/cards/issue \
  -H "Content-Type: application/json" \
  -d '{
    "documentType": "DNI",
    "documentNumber": "12345678",
    "email": "daniel@io.pe",
    "age": 28,
    "cardType": "VISA",
    "currency": "PEN",
    "forceError": false
  }'
```

## Ver tópicos Kafka
```bash
docker exec io-kafka kafka-topics \
  --bootstrap-server localhost:9092 --list
```

## Ver mensajes emitidos exitosamente
```bash
docker exec io-kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic io.cards.issued.v1 \
  --from-beginning
```

## Ver mensajes en el DLQ
```bash
docker exec io-kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic io.card.requested.v1.dlq \
  --from-beginning
```
