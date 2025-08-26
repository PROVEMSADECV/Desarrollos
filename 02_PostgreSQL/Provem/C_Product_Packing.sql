/*
Autor: Manuel Hernandez Ble
Fecha creacion: 26-08-2025
Fecha actualizacion: 26-08-2025

TIPO: INSERT (CREATE)
Descripcipcion: Insertar datos a la tabla Product_packing para el cubicaje de productos 
*/

insert into product_packaging 
(name, sequence, product_id, qty, create_uid, create_date, write_uid, write_date)
values 
('260PZA',
1,
14852,
260,
1,
'2025-08-26 23:19:44.052',
1,
'2025-08-26 23:19:44.052'
)


/*
Autor: Manuel Hernandez Ble
Fecha creacion: 26-08-2025
Fecha actualizacion: 26-08-2025

TIPO: SELECT (READ)
Descripcipcion: Leer datos a la tabla Product_packing para el cubicaje de productos 
*/

select * from product_product pp where pp.barcode = 'PPD3219V2'

select * from product_packaging