# Referencia da API — Meteor 2.0

> **Ultima atualizacao:** 11/11/2026 (refatoracao de UI/UX no frontend — modo claro legivel com paleta slate e tokens semanticos, i18n PT/ES completo com datas por idioma, a11y com `title`/`aria-label` descritivos, graficos adaptativos ao tema e home com exatamente 8 materias de blog — a API/backend nao mudou, apenas a contagem de testes: 368)
>
> **Documentos relacionados:** [SYSTEM_SPEC.md](./SYSTEM_SPEC.md) · [GUIA_DESENVOLVEDOR.md](./GUIA_DESENVOLVEDOR.md) · [../README.md](../README.md)

**Base URL:**
- Dev local: `http://localhost:3001`
- Producao (backend direto): `https://meteor2-0-backend.vercel.app`
- Producao (via frontend, mesmo origin): `https://meteor2-0-frontend.vercel.app/api` — o rewrite em `apps/frontend/vercel.json` faz proxy de `/api/*` para o backend

**Envelope global:** todo response de sucesso passa pelo `EnvelopeInterceptor` e chega como `{"success": true, "data": <payload>, "error": null}`. Os exemplos deste documento mostram o payload de `data` por brevidade (exceto onde o envelope e relevante, como erros).

---

## GET /

Raiz do servico — mesma resposta do `/health`. Existe para smoke test rapido em producao (antes respondia `NotFoundException: Cannot GET /`).

**Response:**
```json
{
  "status": "ok",
  "service": "meteor-backend"
}
```

---

## GET /health

Verificacao de saude do servico.

**Response:**
```json
{
  "status": "ok",
  "service": "meteor-backend"
}
```

---

## GET /v1/meteorology

Dados meteorologicos em tempo real para uma localizacao, incluindo previsao horaria (24h) e diaria (7 dias).

**Query Parameters:**
| Parametro | Tipo | Obrigatorio | Descricao |
|-----------|------|-------------|-----------|
| locationId | string | Nao | ID da localizacao (default: ilha-comprida) |

**Localizacoes disponiveis:**
| ID | Nome | Coordenadas |
|----|------|-------------|
| ilha-comprida | Ilha Comprida | -24.73, -47.55 |
| iguape | Iguape | -24.70, -47.55 |
| cananeia | Cananeia | -25.01, -47.92 |
| registro | Registro | -24.48, -47.84 |

> **Resolucao/modelo (MET-04):** os pontos acima sao as **sedes municipais** (IBGE/GeoNames) e as coordenadas vao na query do Open-Meteo — nao sao coordenadas de estacao. A resolucao efetiva e a **do modelo escolhido** (grade do provedor, interpolada para o ponto; nao ha estacao propria). O modelo e configuravel via env `OPEN_METEO_MODELS` (padrao `best_match`, selecao automatica do provedor) e ecoado em `meta.model`. Detalhe: Ilha Comprida (-24.73) e Iguape (-24.70) sao sedes vizinhas (~4 km) — previsoes muito proximas entre as duas sao esperadas, nao e bug de cache.

**Exemplo de Request:**
```
GET /v1/meteorology?locationId=ilha-comprida
```

**Response:**
```json
{
  "location": "Ilha Comprida",
  "locationId": "ilha-comprida",
  "timestamp": "2026-10-30T14:14:22.682Z",
  "source": "live",
  "timezone": "America/Sao_Paulo",
  "fetchedAt": "2026-10-30T14:14:20.123Z",
  "meta": {
    "dataKind": "forecast",
    "provider": "Open-Meteo",
    "model": "best_match"
  },
  "current": {
    "temperature": 21.5,
    "apparentTemperature": 20.8,
    "humidity": 82,
    "windSpeed": 14.3,
    "windGust": 24.1,
    "windDirection": 110,
    "pressure": 1018.2,
    "precipitation": 0,
    "weatherCode": 2
  },
  "hourly": [
    {
      "time": "2026-09-10T14:00:00",
      "temperature": 22,
      "humidity": 80,
      "windSpeed": 15,
      "windGust": 26,
      "weatherCode": 2,
      "precipitationProbability": 10,
      "precipitation": 0,
      "cloudCover": 35,
      "visibility": 10000
    }
  ],
  "daily": [
    {
      "date": "2026-09-10",
      "tempMax": 24,
      "tempMin": 17,
      "weatherCode": 2,
      "precipitationSum": 0,
      "precipitationProbabilityMax": 15,
      "windSpeedMax": 20,
      "uvIndexMax": 6,
      "sunrise": "2026-09-10T06:12:00",
      "sunset": "2026-09-10T18:05:00"
    }
  ]
}
```

**Campos do response — Current:**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| location | string | Nome da localizacao |
| locationId | string | ID da localizacao |
| timestamp | string | Horario da **resposta** da API (ISO 8601 UTC) — nao e o instante de coleta nem de validade |
| source | string | Frescor do conteudo: `live` (coletado da API agora), `stale` (fallback com mais de 24h) ou `sample` (fallback de exemplo deterministico) — **nao** significa "observacao em tempo real" |
| timezone | string | Fuso dos campos temporais `hourly[].time`, `daily[].date`, `sunrise` e `sunset` (wall-clock, sem offset) |
| fetchedAt | string \| null | Momento em que o backend coletou o conteudo da API (ISO 8601 UTC); `null` em caches antigos sem o campo |
| ageHours | number \| null | Idade do conteudo em horas no instante da resposta (derivada de `fetchedAt`, nunca da escrita do arquivo) |
| meta.dataKind | string | Natureza do dado: `forecast` (previsao de modelo meteorologico) ou `sample` (sintetico) |
| meta.provider | string | Provedor dos dados (`Open-Meteo` ou `synthetic`) |
| meta.model | string \| null | Modelo efetivamente pedido ao provedor (padrao `best_match`) |
| current.temperature | number | Temperatura do ar a 2m (Celsius) |
| current.apparentTemperature | number | Sensacao termica (Celsius) |
| current.humidity | number | Umidade relativa (%) |
| current.windSpeed | number | Velocidade media do vento a 10m (km/h) |
| current.windGust | number \| null | Rajada maxima do vento a 10m (km/h); `null` em caches antigos sem o campo |
| current.windDirection | number | Direcao do vento (graus, 0=N/360=N) |
| current.pressure | number | Pressao atmosferica de superficie (hPa) |
| current.precipitation | number | Precipitacao do intervalo corrente (mm/h) |
| current.weatherCode | number | Codigo WMO do tempo |

**Campos do response — Hourly (array de ate 24h a partir da hora atual em SP):**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| hourly[].time | string | Horario local de SP sem offset (YYYY-MM-DDTHH:MM) — interpretar com `timezone` |
| hourly[].temperature | number | Temperatura (Celsius) |
| hourly[].humidity | number | Umidade (%) |
| hourly[].windSpeed | number | Velocidade do vento (km/h) |
| hourly[].windGust | number \| null | Rajada (km/h); `null` em caches antigos |
| hourly[].weatherCode | number | Codigo WMO do tempo |
| hourly[].precipitationProbability | number | Probabilidade de chuva na hora (%) |
| hourly[].precipitation | number | Precipitacao prevista na hora (mm/h) |
| hourly[].cloudCover | number | Cobertura de nuvens (%) |
| hourly[].visibility | number | Visibilidade (metros) |

**Campos do response — Daily (array de 7 dias):**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| daily[].date | string | Data local de SP (YYYY-MM-DD) |
| daily[].tempMax | number | Temperatura maxima (Celsius) |
| daily[].tempMin | number | Temperatura minima (Celsius) |
| daily[].weatherCode | number | Codigo WMO do tempo |
| daily[].precipitationSum | number | Precipitacao **acumulada no dia** (mm/dia) |
| daily[].precipitationProbabilityMax | number | **Maior probabilidade horaria** do dia (%) — nao e probabilidade integrada do dia todo |
| daily[].windSpeedMax | number | Maior velocidade media horaria do vento (km/h) |
| daily[].uvIndexMax | number | Indice UV maximo |
| daily[].sunrise | string | Nascer do sol (local SP, sem offset) |
| daily[].sunset | string | Por do sol (local SP, sem offset) |

---

## Dicionario de Dados — GET /v1/meteorology

Natureza do dado: **previsao de modelo meteorologico** (Open-Meteo agrega modelos como best_match) — nao e observacao de estacao. A validade de cada valor e a hora local de SP indicada em `hourly[].time` / `daily[].date` (complementada por `timezone`).

| Campo | Unidade | Acumulacao / janela | Fuso | Ausencia |
|---|---|---|---|---|
| temperature / tempMax / tempMin | °C | instantaneo / max-min do dia | SP | nunca null em `current` |
| apparentTemperature | °C | instantaneo | SP | — |
| humidity | % | instantaneo | SP | — |
| windSpeed / windSpeedMax | km/h | media 10m / max horario | SP | — |
| windGust | km/null | pico da janela | SP | `null` em cache antigo |
| windDirection | graus (0/360 = N) | instantaneo | SP | — |
| pressure | hPa | superficie, instantaneo | SP | so em `current` |
| precipitation (current/hourly) | mm | **por hora** | SP | — |
| precipitationSum | mm | **por dia** | SP | — |
| precipitationProbability / Max | % | hora / maximo das horas do dia | SP | — |
| cloudCover / visibility | % / m | horario | SP | so em `hourly` |
| uvIndexMax | indice UV | maximo do dia | SP | — |
| sunrise / sunset | ISO local | dia | SP | sem offset |
| timestamp | ISO UTC | instante da **resposta** | UTC | — |
| fetchedAt | ISO UTC | instante da **coleta** | UTC | `null` em cache antigo |

**Tratamento de nulos/ausentes:** `hourly`/`daily` podem ter menos registros que 24/7 quando a fonte falha parcialmente (o backend corta do indice da hora atual em SP); `fetchedAt`/`windGust` sao `null` em caches gravados antes da adicao dos campos; `source: 'sample'` marca conteudo sintetico que **nunca** deve ser apresentado como dado real.

---

## GET /v1/meteorology/news

Noticias meteorologicas e alertas em tempo real, coletados do INMET, CPTEC/INPE e Defesa Civil.

**Query Parameters:**
| Parametro | Tipo | Obrigatorio | Descricao |
|-----------|------|-------------|-----------|
| cityId | string | Nao | Filtrar por cidade (ilha-comprida, iguape, cananeia, registro) |

**Response:**
```json
{
  "news": [
    {
      "id": "string",
      "cityId": "ilha-comprida",
      "title": "Alerta de tempestade para o litoral sul",
      "source": "INMET",
      "type": "alerta",
      "url": "https://apitempo.inmet.gov.br/...",
      "publishedAt": "2026-09-21T12:00:00.000Z"
    }
  ],
  "timestamp": "2026-09-21T12:00:00.000Z"
}
```

**Tipos de noticia:**
| Tipo | Descricao |
|------|-----------|
| alerta | Alerta meteorologico ativo (INMET, Defesa Civil) |
| informe | Informe meteorologico (CPTEC) |
| boletim | Boletim meteorologico geral |

**Fontes de dados:**
- INMET (apitempo.inmet.gov.br) — Estacoes automaticas SP
- CPTEC/INPE (cptec.inpe.br) — Previsoes regionais
- Defesa Civil SP (defesacivil.sp.gov.br) — Alertas de risco

---

## GET /v1/oceanography

Dados oceanicos de ondas, swell e marees.

**Query Parameters:** Nenhum

**Response:**
```json
{
  "location": "Ilha Comprida & Costa",
  "timestamp": "2026-09-10T14:00:00.000Z",
  "current": {
    "waveHeight": 1.1,
    "wavePeriod": 9,
    "waveDirection": 145,
    "swellHeight": 0.9,
    "swellPeriod": 10,
    "swellDirection": 138
  },
  "qualityLabel": "Boas",
  "qualityEmoji": "🏄",
  "bestTime": "07:00 - 10:00",
  "nextTide": "06:45",
  "tideCoefficient": 0.78,
  "spots": [
    {
      "id": "boqueirao-norte",
      "name": "Boqueirao Norte",
      "lat": -24.75,
      "lon": -47.58,
      "level": "intermediate",
      "bestWind": "Terral (Oeste)",
      "exposure": "Sul/Sudeste",
      "howToGetThere": "https://www.google.com/maps/dir/?api=1&destination=-24.75,-47.58"
    }
  ]
}
```

**Campos do response:**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| current.waveHeight | number | Altura da onda (metros) |
| current.wavePeriod | number | Periodo da onda (segundos) |
| current.waveDirection | number | Direcao da onda (graus) |
| current.swellHeight | number | Altura do swell (metros) |
| current.swellPeriod | number | Periodo do swell (segundos) |
| current.swellDirection | number | Direcao do swell (graus) |
| qualityLabel | string | Classificacao: Flat, Pequenas, Boas, Classico! |
| qualityEmoji | string | Emoji da qualidade |
| bestTime | string | Melhor horario para surf |
| nextTide | string | Proxima mare alta |
| tideCoefficient | number | Coeficiente de mare |
| spots | array | Lista de spots de surf |
| spots[].exposure | string | Exposicao do pico |
| spots[].howToGetThere | string | Link Google Maps |

---

## GET /v1/oceanography/hourly

Previsao hourly de ondas para as proximas 12 horas.

**Response:** Array de objetos com os mesmos campos do current do /v1/oceanography, mas ao longo do tempo.

```json
[
  {
    "time": "2026-09-10T15:00",
    "waveHeight": 1.2,
    "wavePeriod": 9.5,
    "waveDirection": 140,
    "swellHeight": 0.8,
    "swellPeriod": 10.2,
    "swellDirection": 135
  }
]
```

---

## GET /v1/oceanography/summary

Resumo tatico de surf gerado por Gemini AI.

**Response:**
```json
{
  "summary": "🏄 **Condições das Ondas**\n- Altura: 1.1m...\n\n🌬️ **Vento**\n- Ventos favoráveis...",
  "cached": false
}
```

| Campo | Tipo | Descricao |
|-------|------|-----------|
| summary | string | Briefing tatico com 5 topicos (Ondas, Vento, Horarios, Points, Alertas) |
| cached | boolean | Se true, dados vieram do cache (1h TTL) |

**Cache:** Resumo e cacheado por 1 hora no backend.

---

## GET /v1/traffic

Status de transito das rodovias regionais.

**Query Parameters:** Nenhum

**Exemplo de Request:**
```
GET /v1/traffic
```

**Response:**
```json
{
  "timestamp": "2026-09-10T14:00:00.000Z",
  "location": "Vale do Ribeira",
  "routes": [
    {
      "id": "sp-222",
      "name": "Rodovia SP-222",
      "stretch": "Iguape ⇄ Cananeia",
      "condition": "LIVRE",
      "description": "Trafego fluindo normalmente sem retencoes.",
      "updatedAt": 1757354400000
    },
    {
      "id": "br-116",
      "name": "Rodovia Regis Bittencourt (BR-116)",
      "stretch": "Trecho Registro",
      "condition": "MODERADO",
      "description": "Fluxo intenso de veiculos pesados na serra.",
      "updatedAt": 1757354400000
    },
    {
      "id": "balsa-cananeia",
      "name": "Travessia de Balsa",
      "stretch": "Cananeia ⇄ Ilha Comprida",
      "condition": "OPERACIONAL",
      "description": "Tempo de espera estimado: 15 min",
      "updatedAt": 1757354400000,
      "waitTimeMinutes": 15
    }
  ]
}
```

**Condicoes possiveis:**
| Condicao | Descricao |
|----------|-----------|
| LIVRE | Trafego fluindo sem restricoes |
| MODERADO | Fluxo intenso mas fluindo |
| LENTO | Retencoes e lentidao |
| OPERACIONAL | Balsa funcionando |
| INTERROMPIDO | Via bloqueada |

---

## GET /v1/news

Noticias de surf (WSL + Circulo Paulista), rankings oficiais WSL e calendario de eventos. Cache 30min no backend.

**Query Parameters:** Nenhum

**Exemplo de Request:**
```
GET /v1/news
```

**Response (payload de `data`):**
```json
{
  "news": [
    {
      "id": "wsl-philippines-simmers-medina-campeoes",
      "title": "Simmers e Medina coroados no Finals Day do Philippines Pro em Cloud 9",
      "source": "WSL",
      "sourceUrl": "https://www.worldsurfleague.com",
      "url": "https://www.worldsurfleague.com/posts/562664/the-cloud-9-dream-ends-in-legendary-wins-from-simmers-and-medina-corona-post-show-finals-day",
      "description": "Finals Day historico em Cloud 9: Caity Simmers venceu Isabella Nichols (12.00 a 10.77)...",
      "image": "https://d3qf8nvav5av0u.cloudfront.net/...",
      "category": "WSL",
      "publishedAt": "2026-11-03T12:00:00.000Z",
      "sample": true
    }
  ],
  "rankings": {
    "men": [
      { "rank": 1, "name": "Yago Dora", "country": "Brazil", "points": 42780, "trend": 2 }
    ],
    "women": [
      { "rank": 1, "name": "...", "country": "...", "points": 0, "trend": 0 }
    ]
  },
  "events": [
    {
      "name": "Philippines Pro",
      "location": "Cloud 9, Siargao Island, Filipinas",
      "dates": "31 Out - 10 Nov 2026",
      "status": "Completed",
      "tour": "Championship Tour"
    }
  ],
  "timestamp": "2026-11-04T12:00:00.000Z"
}
```

**Campos do response:**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| news[].id | string | ID unico da noticia |
| news[].category | string | `WSL` ou `Paulista` |
| news[].publishedAt | string | Data de publicacao (ISO 8601) — sempre 12 noticias (ultimos 7 dias) |
| rankings.men[] / women[] | array | Top 15 do ranking WSL (rank, name, country, points, trend) |
| events[].status | string | `Live`, `Upcoming`, `Standby` ou `Completed` (Live primeiro, depois Upcoming; Completed no fim) |
| timestamp | string | Momento da montagem da resposta (ISO 8601) |

**Fontes (sempre em portugues):** **WSL Latin America** (wsllatinamerica.com/feed — RSS oficial pt-BR) + **Google News RSS** pt-BR filtrado em 7 dias com `WSL`/`"World Surf League"`/`"Philippines Pro"` — feeds mesclados, dedup por titulo, 12 itens mais recentes (a 2a fonte cobre o gap quando o LATAM fica dias parado entre etapas; o sufixo ` - Fonte` do Google News e removido via tag `<source>`) — ambos categoria `WSL`; Google News RSS pt-BR (categoria `Paulista`; o dominio `spsurf.com.br` morreu — NXDOMAIN — e o RSS e o fallback). Rankings/calendario continuam do site oficial WSL (dados estruturados, sem texto). Fallback: `data/fallback-news.json` + amostras estaticas do Philippines Pro (datas congeladas nov/2026, `sample: true`). Refresh: cron diario 03:00 UTC (unico no plano Hobby) + `POST /v1/cron/refresh` (header `x-cron-secret`) + workflow GitHub Actions `refresh-cron.yml` (a cada 6h; exige o repo secret `CRON_SECRET`).

---

## GET /v1/noticias-regionais

Noticias regionais do Vale do Ribeira e status de rodovias.

**Query Parameters:** Nenhum

**Exemplo de Request:**
```
GET /v1/noticias-regionais
```

**Response:**
```json
{
  "news": [
    {
      "id": "reg-001",
      "title": "Defesa Civil emite alerta preventivo para rajadas de vento na costa sul",
      "source": "Defesa Civil SP",
      "sourceUrl": "https://www.defesacivil.sp.gov.br",
      "url": "https://www.defesacivil.sp.gov.br",
      "description": "Alerta preventivo vale para todo o litoral sul de SP com rajadas de ate 60 km/h.",
      "image": "",
      "category": "noticia",
      "publishedAt": "2026-09-12T08:00:00.000Z"
    }
  ],
  "routes": [
    {
      "id": "sp-222",
      "name": "SP-222",
      "condition": "LENTO",
      "description": "Lentidão de 1h 54min — 45,6 km",
      "updatedAt": "2026-10-21T17:48:00-03:00",
      "source": "live",
      "sourceUrl": "https://ccm.artesp.sp.gov.br/rodovias/waze"
    }
  ],
  "timestamp": "2026-09-12T12:00:00.000Z"
}
```

**Campos do response:**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| news[].id | string | ID unico da noticia |
| news[].title | string | Titulo da noticia |
| news[].source | string | Fonte da noticia |
| news[].sourceUrl | string | URL da fonte |
| news[].url | string | URL da noticia |
| news[].description | string | Descricao resumida |
| news[].category | string | Categoria: noticia, transito, policial, turismo, cotidiano |
| news[].publishedAt | string | Data de publicacao (ISO 8601) |
| routes[].id | string | ID da rodovia |
| routes[].name | string | Nome da rodovia |
| routes[].condition | string | Condicao: LIVRE, MODERADO, LENTO, BLOQUEADO, OPERACIONAL, INTERROMPIDO |
| routes[].description | string | Descricao da condicao |
| routes[].updatedAt | string | Data/hora da coleta (ISO 8601) |
| routes[].source | string | `live` (ARTESP/Waze em tempo real) ou `estimated` (snapshot estatico) |
| routes[].sourceUrl | string | Link publico para verificar a via (`""` quando nao ha fonte confiavel) |

---

## GET /v1/noticias-regionais/news

Noticias regionais filtradas por categoria (retorna **array** de `RegionalNewsItem`, sem `routes` nem `timestamp`).

**Query Parameters:**
| Parametro | Tipo | Obrigatorio | Descricao |
|-----------|------|-------------|-----------|
| category | string | Nao | `todas` (default), `transito`, `policial`, `turismo`, `cotidiano`, `noticia` |

**Exemplo de Request:**
```
GET /v1/noticias-regionais/news?category=transito
```

**Response (payload de `data`):**
```json
[
  {
    "id": "reg-1qxqale",
    "title": "Adolescente atropelado por motociclista sem CNH em Santos recebe alta",
    "source": "Santa Portal",
    "sourceUrl": "https://santaportal.com.br",
    "url": "https://santaportal.com.br/baixada/...",
    "description": "Condutor, de 22 anos, segue internado...",
    "image": "https://santaportal.com.br/wp-content/uploads/2026/08/...",
    "category": "transito",
    "publishedAt": "2026-09-24T23:15:00.000Z"
  }
]
```

**Nota:** a categoria e classificada automaticamente no coletor RSS (`noticias-regionais.repository.classify`) por keyword do titulo/descricao. Cache 30min; `forceRefresh()` re-coleta os feeds (cron 1h).

---

## GET /v1/noticias-regionais/routes

Apenas o status das rodovias regionais (retorna **array** de `TrafficRoute`).

**Query Parameters:** Nenhum

**Exemplo de Request:**
```
GET /v1/noticias-regionais/routes
```

**Response (payload de `data`):**
```json
[
  {
    "id": "sp-222",
    "name": "SP-222",
    "condition": "LENTO",
    "description": "Lentidão de 1h 54min — 45,6 km",
    "updatedAt": "2026-10-21T17:48:00-03:00",
    "source": "live",
    "sourceUrl": "https://ccm.artesp.sp.gov.br/rodovias/waze"
  },
  {
    "id": "br-116",
    "name": "BR-116 (Regis Bittencourt)",
    "condition": "MODERADO",
    "description": "Desvio para BR-116 pela interdicao da SP-165. Fluxo elevado de veiculos na serra",
    "updatedAt": "2026-09-21T12:00:00.000Z",
    "source": "estimated",
    "sourceUrl": "https://www.gov.br/dnit/pt-br"
  }
]
```

**Campos:** mesmos de `routes[]` no endpoint pai (`id`, `name`, `condition`, `description`, `updatedAt`, `source`, `sourceUrl`). Rotas (5): SP-222, BR-116 (Regis Bittencourt), SP-165, Balsa Cananeia-Ilha Comprida, SP-055.

**Proveniencia:** SP-222/SP-165/SP-055 (estaduais) recebem dado **ao vivo** do painel Waze do CCM/ARTESP (`source: "live"`). BR-116 (federal/DNIT) e a balsa nao tem fonte publica de status — ficam `source: "estimated"` com o snapshot estatico (a balsa sem `sourceUrl`). Com `ARTESP_API_KEY` configurada, ocorrencias ativas da API oficial tambem alimentam as tres estaduais (cache 10min respeita o limite de 12 req/h).

---

## GET /v1/comercio

Diretorio comercial de Ilha Comprida com 50 estabelecimentos geolocalizados.

**Query Parameters:** Nenhum

**Exemplo de Request:**
```
GET /v1/comercio
```

**Response:**
```json
{
  "commerce": [
    {
      "id": "parada-do-surf",
      "name": "Parada do Surf",
      "sector": "alimentacao",
      "subsector": "Lanchonete",
      "lat": -24.7400,
      "lon": -47.5600,
      "address": "Av. Beira Mar, 20.000 - Aragarças",
      "description": "Lanchonete tematica voltada para surfistas.",
      "phone": "(13) 99770-0927",
      "googleMapsUrl": "https://maps.google.com/?q=-24.7400,-47.5600"
    }
  ],
  "timestamp": "2026-09-11T00:00:00.000Z"
}
```

**Campos do response:**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| commerce[].id | string | ID unico do comercio |
| commerce[].name | string | Nome do estabelecimento |
| commerce[].sector | string | Setor: alimentacao, hospedagem, comercio, servicos, lazer |
| commerce[].subsector | string | Subsetor (ex: Lanchonete, Pousada, Supermercado) |
| commerce[].lat | number | Latitude |
| commerce[].lon | number | Longitude |
| commerce[].address | string | Endereco de referencia |
| commerce[].description | string | Descricao do estabelecimento |
| commerce[].phone | string | Telefone (ou "Nao informado") |
| commerce[].googleMapsUrl | string | Link para Google Maps |

**Setores disponiveis:**
| Setor | Quantidade | Descricao |
|-------|-----------|-----------|
| alimentacao | 15 | Restaurantes, lanchonetes, padarias, bares |
| hospedagem | 13 | Pousadas, hotels, camping, hostels |
| comercio | 12 | Supermercados, lojas, mercados |
| servicos | 6 | Postos, oficinas, lavanderias |
| lazer | 4 | Escolas de surf, ecoturismo, locacao |

---

## GET /v1/comercio/commerce

Comercios em **array plano** (sem envelope `{commerce, timestamp}` do endpoint pai). Com `sector` retorna os filtrados; sem parametro, retorna os 50.

**Query Parameters:**
| Parametro | Tipo | Obrigatorio | Descricao |
|-----------|------|-------------|-----------|
| sector | string | Nao | `alimentacao`, `hospedagem`, `comercio`, `servicos`, `lazer` |

**Exemplo de Request:**
```
GET /v1/comercio/commerce?sector=lazer
```

**Response (payload de `data` — array):**
```json
[
  {
    "id": "escola-de-surf-vale-do-ribeira",
    "name": "Escola de Surf Vale do Ribeira",
    "sector": "lazer",
    "subsector": "Esportes Nauticos",
    "lat": -24.7405,
    "lon": -47.5605,
    "address": "Proximo a Parada do Surf",
    "description": "Ensino de surfe para iniciantes e intermediarios, aluguel de pranchas softboard e aulas particulares.",
    "phone": "(13) 3842-3142",
    "googleMapsUrl": "https://maps.google.com/?q=-24.7405,-47.5605"
  }
]
```

**Campos:** identicos a `commerce[]` do endpoint pai. Setor invalido retorna array vazio (nao 404).

---

## Formato de Erro (ApiEnvelope)

Todos os erros retornam no formato padronizado:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "NOT_FOUND",
    "message": "Localizacao nao encontrada"
  }
}
```

**Codigos de erro:**
| Codigo | HTTP Status | Descricao |
|--------|-------------|-----------|
| NOT_FOUND | 404 | Recurso nao encontrado |
| VALIDATION_ERROR | 400 | Parametros invalidos |
| INTERNAL_ERROR | 500 | Erro interno do servidor |
| RATE_LIMITED | 429 | Muitas requisicoes |

---

## Rate Limiting

- `@nestjs/throttler` v6: **60 requisicoes por minuto por IP** (`ttl: 60_000`, `limit: 60` em `app.module.ts`)
- **Loopback isento:** `127.0.0.1` / `::1` (`skipIf`) — dev local e testes nunca recebem 429
- Headers de resposta (quando ativo):
  - `X-RateLimit-Limit`: Limite maximo
  - `X-RateLimit-Remaining`: Requisicoes restantes
  - `X-RateLimit-Reset`: Segundos ate o reset
- Ao exceder: HTTP **429** com header `Retry-After` e corpo no formato ApiEnvelope:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "ThrottlerException",
    "message": "ThrottlerException: Too Many Requests"
  }
}
```

---

## CORS

O backend aceita requisicoes do frontend configurado em `FRONTEND_ORIGIN` (default: http://localhost:3000).

---

## Fallback

Quando uma API externa falha, o sistema retorna dados do fallback diario salvo em disco. O frontend mostra o horario da ultima atualizacao para transparencia.

Para forcar atualizacao do fallback: `POST /v1/cron/refresh`, aguardar o cron diario (03:00 UTC) ou reiniciar o backend local (que re-busca dados na proxima requisicao).

> **Serverless (Vercel):** a raiz do bundle e read-only — o `FallbackService` escreve em `/tmp` (persistente por instancia quente) e le em cascata (`/tmp` → cwd). Sem instancia quente, as APIs externas sao a fonte primaria.

---

## POST /v1/iron/chat

Rota para envio de mensagens ao agente IA (Irons / MeteorBot).

**Headers:**
| Header | Tipo | Obrigatorio | Descricao |
|--------|------|-------------|-----------|
| Content-Type | string | Sim | application/json |

**Request Body:**
```json
{
  "message": "Qual a previsão do tempo amanhã?",
  "history": [
    { "role": "user", "content": "Como está o mar?" },
    { "role": "assistant", "content": "O swell está em 1,2 m..." }
  ],
  "sessionId": "abc123"
}
```

| Campo | Tipo | Obrigatorio | Descricao |
|-------|------|-------------|-----------|
| message | string | Sim | Mensagem do usuario (1-500 chars) |
| history | array | Nao | Historico recente (max 20 turns `{role, content}`) — o cliente mantem o estado; backend e stateless |
| sessionId | string | Nao | Identificador do cliente, apenas para logs (max 64) |

**Limite:** 5 requisicoes/min por IP (throttle dedicado, mais restritivo que o global).

**Response:**
```json
{
  "reply": "Amanhã em Ilha Comprida...",
  "data": { "contextCollected": true, "ragHits": 3 },
  "sources": [
    {
      "title": "SYSTEM_SPEC.md",
      "section": "Clima",
      "source": "docs",
      "snippet": "previsão do tempo com ondas swell vento..."
    }
  ]
}
```

| Campo | Tipo | Descricao |
|-------|------|-----------|
| reply | string | Resposta do Irons (persona em `systemInstruction`, dados da app no 1º turno) |
| data.contextCollected | boolean | Se true, contexto dos serviços foi coletado com sucesso |
| data.ragHits | number | Quantidade de trechos do knowledge base injetados no contexto |
| sources | array | **Opcional** — trechos RAG que fundamentaram a resposta (`source: docs \\| data`); ausente quando o retrieval nao retorna nada |

**Comportamento:**
- **Timeout de 45s** na chamada ao Gemini — ao expirar, a rota devolve uma mensagem de fallback curta em vez de travar o chat.
- Falha do RAG nunca bloqueia o chat (resposta segue sem `sources`).
- Retrieval RAG: hibrido (embedding Gemini 60% + BM25 40%), **topK=3**, com cache LRU por 5 min.
- **Envelope no cliente:** A resposta de sucesso chega encapsulada pelo `EnvelopeInterceptor` (`{ success: true, data: <payload>, error: null }`). O frontend (`ChatWidget`) desempacota com fallback (`json.data?.reply ?? json.reply`) e sanitiza o `history` (removendo entradas vazias para garantir cumprimento do Zod no backend).
- **Tratamento de Rate Limit (HTTP 429):** Ao exceder o limite de 5 req/min, o frontend exibe mensagem amigável específica sobre o limite temporal.

---

## GET /v1/cron/status

Retorna o status do agente de refresh automatico.

**Response (payload de `data`):**
```json
{
  "lastRefresh": "2026-09-21T10:00:00.000Z",
  "lastNewsRefresh": "2026-09-21T11:00:00.000Z",
  "isRefreshing": false
}
```

**Campos:**
| Campo | Tipo | Descricao |
|-------|------|-----------|
| lastRefresh | string \| null | Data/hora do ultimo refresh completo (ISO 8601) |
| lastNewsRefresh | string \| null | Data/hora do ultimo refresh leve de noticias (cron diario ou manual) |
| isRefreshing | boolean | Se true, refresh esta em andamento |

---

## GET /v1/cron/refresh

Refresh manual/agendado via **GET** — a Vercel so dispara crons com GET (`POST` continua aceito para uso manual).

**Autenticacao (todas exigem o valor real de `CRON_SECRET`; nao ha default):**

| Fonte | Como | Aceito em |
|-------|------|-----------|
| Authorization | `Authorization: Bearer <CRON_SECRET>` | GET + POST |
| Header | `x-cron-secret: <CRON_SECRET>` | GET + POST |

> **`?secret=` em query foi REMOVIDO (05/12, auditoria de seguranca)** — query string vaza em logs de acesso, historico de navegador e cabecalho `Referer`. Use apenas header.
>
> **`x-vercel-cron: 1` NAO autoriza.** O header era aceito no passado mas e spoofavel por qualquer cliente, entao foi removido — apenas o `CRON_SECRET` real e aceito. A Vercel envia `Authorization: Bearer <CRON_SECRET>` automaticamente nos crons (basta configurar a env var `CRON_SECRET` no dashboard).

**Query Parameters:**
| Parametro | Tipo | Obrigatorio | Descricao |
|-----------|------|-------------|-----------|
| scope | string | Nao | `news` (padrao: `all`) — `news` roda so rankings + noticias + regionais (leve) |

**Exemplo:**
```
GET /v1/cron/refresh?scope=news
GET /v1/cron/refresh          (refresh completo)
```

**Response:** mesmo formato do `POST /v1/cron/refresh` abaixo.

**Crons na Vercel** (em `apps/backend/vercel.json`): único `0 3 * * *` (03:00 UTC) → refresh completo. Limite do plano Hobby: 1 cron/dia — em serverless o `RefreshService` **nao** agenda refresh no startup (o filesystem e efemero); o agendamento vem dos crons (demais atualizacoes: `POST/GET /v1/cron/refresh` manual ou refresh por demanda).

---

## POST /v1/cron/refresh

Forca refresh manual de todas as fontes de dados. Aceita `scope=news` igual ao GET.

**Headers:**
| Header | Tipo | Obrigatorio | Descricao |
|--------|------|-------------|-----------|
| x-cron-secret | string | Sim | Chave de autenticacao (CRON_SECRET) |

**Response (sucesso — envelope externo + payload interno):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "details": {
      "meteorology": "OK (4/4)",
      "oceanography": "OK",
      "weather-news": "OK",
      "rankings": "OK (15 men, 15 women, 7 events)",
      "news": "OK",
      "regional-news": "OK"
    },
    "duration": 3617
  },
  "error": null
}
```

| Campo (em `data`) | Tipo | Descricao |
|-------|------|-----------|
| success | boolean | `false` se um refresh ja estava em andamento (retorna `details: {}`, `duration: 0`) |
| details.* | string | `OK` / `OK (n men, n women, n events)` ou `ERROR: <motivo>` por modulo; meteorologia reporta **por cidade**: `OK (4/4)`, `ERROR parcial (3/4 OK): iguape: sem dados` ou `ERROR (4/4 falharam): ...` |
| duration | number | Duracao total em ms — fontes pesadas rodam em paralelo (`Promise.allSettled`) |

**Response (secret invalido ou ausente — HTTP 401):**
```json
{
  "success": false,
  "data": null,
  "error": { "code": "UnauthorizedException", "message": "Invalid CRON_SECRET" }
}
```

**Response (`CRON_SECRET` nao configurado no ambiente — HTTP 401):**
```json
{
  "success": false,
  "data": null,
  "error": { "code": "UnauthorizedException", "message": "CRON_SECRET not configured" }
}
```

> **Nota:** o `@HttpCode(200)` do controller vale para o caminho de sucesso; quando o `CronController` lanca `UnauthorizedException`, o `HttpExceptionFilter` intercepta e devolve **HTTP 401** com o envelope `{success, data, error}` padrao. Verifique sempre o status HTTP **e** o campo `error`.

---

## Fontes de Dados Externas

> **[LLM_CONTEXT] Gemini API — Migração de Chaves (Set/2026)**
> O Google migrou as chaves de API do Google AI Studio para o Gemini.
> Formato antigo: `AIzaSy...` → Formato novo: `AQ.SUA_CHAVE_AQUI`
> As chaves novas são vinculadas a uma conta de serviço interna do Google Cloud, permitindo controle de acesso mais restrito.
> Para obter uma nova chave: https://aistudio.google.com/apikey
> O endpoint da API continua o mesmo: `https://generativelanguage.googleapis.com/v1beta/models`
> O SDK `@google/genai` aceita ambos os formatos — a mudança é transparente para o código.
> Uses do Gemini no Meteor 2.0: resumo tático de surf (oceanography/summary) e chatbot Irons (iron/chat).

| Fonte | API | Custo | Uso |
|-------|-----|-------|-----|
| Open-Meteo | Forecast API | Gratuita | Previsao do tempo (current, hourly, daily) |
| Open-Meteo | Marine API | Gratuita | Dados de ondas, swell, marees |
| RainViewer | Weather Maps | Gratuita | Radar de precipitacao em tempo real |
| INMET | Avisos | Gratuita | Alertas meteorologicos oficiais |
| CPTEC/INPE | Previsao Numerica | Gratuita | Modelos GFS, ECMWF, COSMO-Brasil |
| Defesa Civil SP | Alertas | Gratuita | Alertas de desastres e cheias |
| Marinha do Brasil | Avisos Maritimos | Gratuita | Alertas costeiros e de mare |
| OpenStreetMap | Tiles | Gratuita | Mapas base (sem API key) |
| OSRM | Routing | Gratuita | Rotas "Como Chegar" (demo server) |

### RainViewer (Radar)
- Endpoint: `https://api.rainviewer.com/public/weather-maps.json`
- Tiles: `https://tilecache.rainviewer.com{path}/512/{z}/{x}/{y}/2/1_1.png`
- Sem necessidade de API key
- Atualizado a cada 10 minutos
