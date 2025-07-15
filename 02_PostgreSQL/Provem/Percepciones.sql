/*
Autor: Manuel Hernandez Ble
Fecha creacion: 15-07-2025
Fecha actualizacion: 15-07-2025

Descripcipcion: Obtener las percepciones por empleados con la regla salarial correspondiente.
Link de reporte principal: https://lookerstudio.google.com/reporting/f9228c10-d83d-49a6-8ef1-89f1a0a7d0e8/page/p_sjv1jyj3pd
*/

select  
he."name" as empleado,
hd.complete_name  ,
hpr."name" as nombre_nomina,
hps."name"  as tipo,
hj.name as puesto,
hpr.date_end,
hpr.mes ,
sum(hpl.amount) as importe
from hr_payslip_line hpl 
inner join hr_salary_rule hsr on hsr.id = hpl.salary_rule_id 
inner join hr_payslip hp on hp.id = hpl.slip_id 
inner join hr_employee he on he.id = hp.employee_id 
inner join hr_department hd on hd.id = he.department_id
inner join hr_payslip_run hpr on hpr.id = hp.payslip_run_id
inner join hr_payroll_structure hps on hps.id = hp.struct_id 
inner join hr_salary_rule_category hsrc on hsrc.id = hpl.category_id
inner join hr_job hj on hj.id = he.job_id
where hsr.code in ('TPER') 
and hp.state = 'done' 
group by 1,2,3,4,5,6,7
order by hpr.date_end desc