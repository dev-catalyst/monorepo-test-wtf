{{/*
Expand the name of the chart.
*/}}
{{- define "service.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to this (by the DNS naming spec).
If release name contains chart name it will be used as a full name.
*/}}
{{- define "service.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "service.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "service.labels" -}}
helm.sh/chart: {{ include "service.chart" . }}
{{ include "service.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "service.selectorLabels" -}}
app.kubernetes.io/name: {{ include "service.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}


{{/*
Define container env
*/}}
{{- define "service.env" -}}
- name: NAMESPACE
  valueFrom:
    fieldRef:
      fieldPath: metadata.namespace
- name: AWS_REGION
  value: {{ .Values.configuration.awsRegion | quote }}
- name: NODE_ENV
  value: {{ .Values.configuration.nodeEnv | quote }}
- name: KAFKA_BROKERS
  value: {{ .Values.configuration.kafkaBrokers | quote }}
- name: KAFKA_SESSION_TIMEOUT
  value: {{ .Values.configuration.kafkaSessionTimeout | quote }}
- name: KAFKA_GROUP_ID
  valueFrom:
    fieldRef:
      fieldPath: metadata.labels['app.kubernetes.io/component']
- name: NX_REJECT_UNKNOWN_LOCAL_CACHE
  value: "0"
- name: NX_DAEMON
  value: "true"
- name: ENCRYPTION_ALGORITHM
  value: "aes-256-cbc"
- name: DATABASE_SSL
  value: "true"
- name: GAME_AGGREGATOR_HTTP_PORT
  value: {{ index .Values.deployments "service-game-aggregator" "httpPort" | quote }}
- name: LEAGUE_MANAGEMENT_HTTP_PORT
  value: {{ index .Values.deployments "service-league-management" "httpPort" | quote }}
- name: RGS_REDIS_URL
  value: "redis://{{ .Values.configuration.redis.url }}:{{ .Values.configuration.redis.port }}"
- name: GAME_AGGREGATOR_URL
  value: "{{ .Values.configuration.aggregator.apiUrl }}"
- name: GAME_LAUNCHER_URL
  value: "{{ .Values.configuration.launcher.url }}"
- name: LEGACY_BASE_URL
  value: "{{ .Values.configuration.launcher.legacyBaseUrl }}"
- name: GAME_RESULT_ENCRYPTION_KEY
  value: "OKGkUWqYTp9bOUiz"
- name: SENTRY_RELEASE
  value: {{ .Values.image.tag | default .Chart.AppVersion | quote }}
- name: RAFFLE_MODE_ENABLED
  value: "true"
- name: RAFFLE_REWARD_TICKETS
  value: "10"
- name: SMARTICO_RAFFLE_ID
  value: {{ .Values.configuration.smartico.raffleId | quote }}
- name: SMARTICO_BRAND_ID
  value: {{ .Values.configuration.smartico.brandId | quote }}
- name: SMARTICO_BASE_URL
  value: {{ .Values.configuration.smartico.baseUrl | quote }}
- name: SMARTICO_TOKEN
  value: {{ .Values.configuration.smartico.token | quote }}
{{- end }}
