# UI Inspiration

Imagens de referência visual para o core agent durante a implementação do Prioris2.0.

## Como usar

Quando pedires uma UI, referencia as imagens relevantes:

```
Implementa a página de login. Referência: docs/inspiration/auth/login-stripe.png
```

O core agent lê as imagens diretamente e usa-as como contexto para as decisões de UI — layout, densidade, hierarquia, componentes.

## Estrutura

```
auth/         ← login, signup, onboarding screens
dashboard/    ← dashboards, data views, charts
tables/       ← tabelas de dados, listas com métricas
forms/        ← formulários, multi-step flows, wizards
components/   ← badges, cards, tooltips, empty states
```

## Regras

- As imagens são **referência**, não cópia — o design system do Prioris tem prioridade
- Referencia sempre o ficheiro específico, não a pasta inteira
- Formatos aceites: PNG, JPG, WebP
- Nomeia os ficheiros de forma descritiva: `dashboard-linear-overview.png`, `table-stripe-invoices.png`
