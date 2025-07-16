/*
Autor: Manuel Hernandez Ble
Fecha creacion: 15-07-2025
Fecha actualizacion: 16-07-2025

Descripcipcion: Obtener los gastos por asiento contable. NO SE COMTENPLA DEPRECIACIONES
Link de reporte principal: https://lookerstudio.google.com/reporting/3e384d17-5c97-4f66-96b3-750a09fcefdc/page/p_oi5kjk7jtd
*/

select  
aml.id, 
aml.debit as amount,
aml.balance ,
rc.name as moneda,
concat(AA.code,' ', AA.name) as cuenta_contable,
aml."date" as date_aml,
aaa."name" as cuenta_analitica,
rp."name" as proveedor,
am."date" as date_am,
aml."ref" as cp_referencia,
aml.quantity as cantidad,
concat('[',pp.default_code,'] ',pt.name ) as producto,
am.name as nombre_factura,
aj."name" as diario,
ai."x_studio_field_KoRf6" as cd,
aml.name as descripcion,
ai.origin as po,
ai.date_invoice as fecha_Factura,
ai.number as factura,
pu.name as unidad,
categorias.name as categoria,
ai.id
from 
account_move am 
inner join account_move_line aml on aml.move_id = am.id 
left join res_partner rp on rp.id = aml.partner_id 
inner join account_analytic_account aaa on aaa.id = aml.analytic_account_id
inner join account_account aa on aa.id = aml.account_id
left join product_product pp on pp.id  = aml.product_id 
left join product_template pt on pt.id = pp.product_tmpl_id 
inner join product_uom pu on pu.id = aml.product_uom_id 
inner join res_currency rc on rc.id = am.currency_id 
left join account_invoice ai on ai.number = am."name" 
left join account_journal aj on aj.id = aml.journal_id 
left join product_category categorias on categorias.id = pt.categ_id 
where aml.debit > 0 
and aa.code like '60%'and aml."date" > '2024-01-01' and am.state = 'posted'  