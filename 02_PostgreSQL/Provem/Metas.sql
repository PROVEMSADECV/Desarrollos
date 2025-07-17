/*
Autor: Fernanda Tellezgirón
Fecha creacion: 16-07-2025
Fecha actualizacion: 16-07-2025

Descripcipcion: Consulta de metas y ventas de comerciales.
Link de reporte principal: https://lookerstudio.google.com/u/0/reporting/0a0d848a-267c-4bd7-9b6c-64416abcc605/page/p_gr4ukeg5td
*/

WITH facturas AS (
    SELECT 
        ai.user_id,
        ail.account_analytic_id,
        ai.partner_id,
        pc.id AS categoria_id,
        pt.type,
        pp.weight,
        pu.factor,
        ail.quantity,
        ail.price_subtotal_signed,
        CASE 
            WHEN ai."x_studio_field_uuuF0" IS NULL THEN EXTRACT(YEAR FROM ai.date_invoice::date)
            ELSE EXTRACT(YEAR FROM ai."x_studio_field_uuuF0"::date)
        END AS anio,
        CASE 
            WHEN ai."x_studio_field_uuuF0" IS NULL THEN EXTRACT(MONTH FROM ai.date_invoice::date)
            ELSE EXTRACT(MONTH FROM ai."x_studio_field_uuuF0"::date)
        END AS mes
    FROM account_invoice ai
    JOIN account_invoice_line ail ON ail.invoice_id = ai.id
    JOIN product_product pp ON pp.id = ail.product_id
    JOIN product_template pt ON pt.id = pp.product_tmpl_id
    JOIN product_uom pu ON pu.id = ail.uom_id
    JOIN product_category pc ON pc.id = ail.categoria_producto
    WHERE ai.partner_id NOT IN (5784)
      AND pc.id NOT IN (1,3,31,27,38,32,46,19,25,40)
      AND ai.state IN ('open', 'paid')
      AND ai.type = 'out_invoice'
      AND ai.amount_untaxed != 0
      AND ai.company_id = 1
      AND ail.product_id NOT IN (8774, 8775, 8773, 8771, 8776)
      AND COALESCE(ai."x_studio_field_uuuF0", ai.date_invoice)::date >= '2025-01-01'
),
ventas AS (/**/
   	SELECT 
        user_id,
        account_analytic_id,
        anio,
        mes,
        SUM(
            CASE 
                WHEN type = 'service' THEN 1 * (quantity / factor)
                WHEN weight = 0 THEN 1 * (quantity / factor)
                ELSE weight * (quantity / factor)
            END
        ) AS kg_venta,
        SUM(
        	CASE
        		WHEN type = 'service' THEN price_subtotal_signed /(quantity / factor*1)
        		WHEN weight = 0 THEN price_subtotal_signed / (quantity / factor*1)
        		ELSE price_subtotal_signed / (quantity / factor * weight)
        	END
        ) AS precio_kg,
        SUM(price_subtotal_signed) AS mxn_venta
    FROM facturas
    GROUP BY 1,2,3,4
),
metas AS (
    SELECT 
        sg.user_id,
        sg.account_analytic_id,
        sg.end_date,
        EXTRACT(YEAR FROM sg.end_date) AS m_anio,
        EXTRACT(MONTH FROM sg.end_date) AS m_mes,
        SUM(sg.tons_to_cover) AS kg_meta,
        SUM(sg.total_amount) AS mxn_meta,
        0 as m_precio_kg
    FROM sales_goal sg
    GROUP BY 1,2,3,4,5,8
),
ventasymetas AS(
    SELECT 
        COALESCE(v.user_id, m.user_id) AS user_id,
        COALESCE(v.account_analytic_id, m.account_analytic_id) AS account_analytic_id,
        COALESCE(v.anio, m.m_anio) AS anio,
        COALESCE(v.mes, m.m_mes) AS mes,
        COALESCE(v.kg_venta, 0) AS kg_venta,
        COALESCE(m.kg_meta, 0) AS kg_meta,
        COALESCE(v.kg_venta, 0) - COALESCE(m.kg_meta, 0) AS kg_diferencia,
        COALESCE(v.mxn_venta, 0) AS mxn_venta,
        COALESCE(m.mxn_meta, 0) AS mxn_meta,
        COALESCE(v.mxn_venta, 0) - COALESCE(m.mxn_meta, 0) AS mxn_diferencia,
        COALESCE(v.precio_kg, 0) - COALESCE(m.m_precio_kg, 0) AS precio_kg,
        m.end_date,
       CASE
          WHEN m.end_date IS NULL THEN 0
          WHEN m.end_date <= CURRENT_DATE THEN 
              (m.end_date::date - DATE_TRUNC('year', CURRENT_DATE)::date)::int
          ELSE 
              (CURRENT_DATE - DATE_TRUNC('year', CURRENT_DATE)::date)::int
      END AS dias_mes
    FROM ventas v
    FULL OUTER JOIN metas m
        ON v.user_id = m.user_id AND v.account_analytic_id = m.account_analytic_id and v.anio= m.m_anio and v.mes=m.m_mes
),
acumulado AS (
    SELECT 
        vym.user_id,
        vym.account_analytic_id,
        vym.anio,
        vym.mes,
        vym.mxn_venta,
        vym.mxn_meta,
        SUM(vym.mxn_venta) OVER (
            PARTITION BY vym.user_id, vym.account_analytic_id, vym.anio
            ORDER BY vym.anio, vym.mes
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS mxn_venta_acumulado,
         SUM(vym.mxn_meta) OVER (
            PARTITION BY vym.user_id, vym.account_analytic_id, vym.anio
            ORDER BY vym.anio, vym.mes
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS mxn_meta_acumulado,
	SUM(vym.kg_venta) OVER (
            PARTITION BY vym.user_id, vym.account_analytic_id, vym.anio
            ORDER BY vym.anio, vym.mes
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS kg_venta_acumulado,
         SUM(vym.kg_meta) OVER (
            PARTITION BY vym.user_id, vym.account_analytic_id, vym.anio
            ORDER BY vym.anio, vym.mes
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS kg_meta_acumulado
    FROM ventasymetas vym
)
SELECT 
    vym.anio,
    vym.mes,
    vym.end_date,
    rp.name AS Comercial,
    aaa.name AS AnalyticAccount,
    vym.kg_venta,
    vym.kg_meta,
    vym.mxn_venta,
    vym.mxn_meta,
    vym.precio_kg,
    vym.dias_mes,
    a.mxn_venta_acumulado,
   	a.kg_venta_acumulado,
 	a.mxn_meta_acumulado,
   	a.kg_meta_acumulado,
    a.mxn_venta_acumulado/ vym.dias_mes * 360 as mxn_proyectado,
    a.kg_venta_acumulado/ vym.dias_mes * 360 as kg_proyectado,
    SUM(vym.mxn_meta) OVER (
        PARTITION BY vym.user_id, vym.account_analytic_id, vym.anio
        ORDER BY vym.anio
    ) AS mxn_meta_anualizado,
    SUM(vym.kg_meta) OVER (
        PARTITION BY vym.user_id, vym.account_analytic_id, vym.anio
        ORDER BY vym.anio
    ) AS kg_meta_anualizado
FROM ventasymetas vym
LEFT JOIN account_analytic_account aaa ON aaa.id = vym.account_analytic_id
LEFT JOIN res_users ru ON ru.id = vym.user_id
LEFT JOIN res_partner rp ON rp.id = ru.partner_id
LEFT JOIN acumulado a ON vym.user_id = a.user_id AND vym.account_analytic_id = a.account_analytic_id AND vym.anio = a.anio AND vym.mes = a.mes