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
- name: APP_EVENT_EMITTER_TIMEOUT
  value: {{ .Values.configuration.appEventEmitterTimeout | quote }}
- name: NX_REJECT_UNKNOWN_LOCAL_CACHE
  value: "0"
- name: NX_DAEMON
  value: "true"
- name: HTTP_PORT
  value: "3000"
- name: REDIS_SLOTCLUB_URL
  value: "redis://{{ .Values.configuration.redis.url }}:{{ .Values.configuration.redis.port }}"
{{- end }}
