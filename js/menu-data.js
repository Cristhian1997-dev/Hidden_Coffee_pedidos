const WHATSAPP_NUMBER = '50254997168';

const MENU = {
    categories: [
        {
            id: 'clasicos',
            name: 'Los Clásicos',
            items: [
                { id:"espresso", name:"Espresso", desc:"Corto e intenso.", price: 20, needsMilk: false },
                { id:"cortado", name:"Cortado", desc:"Con un toque de leche.", price: 20, needsMilk: true },
                { id:"americano", name:"Americano", desc:"Suave y largo.", price: 20, needsMilk: false },
                { id:"capuccino", name:"Capuccino", desc:"Espuma cremosa.", price: 25, needsMilk: true }
            ]
        },
        {
            id: "sin-cafe",
            name: "Sin Café",
            items: [
                { id:"chocolate", name:"Chocolate", desc:"Caliente o frío.", price: 30, needsMilk: true },
                { id:"chai", name:"Chai", desc:"Especiado.", price: 30, needsMilk: true },
                { id:"matcha", name:"Matcha", desc:"Verde y suave.", price: 30, needsMilk: false }
            ]
        },
        {
            id: "postres",
            name: "Postres",
            items: [
                { id:"pie-limon", name:"Pie de Limon", desc:"Suave y cremoso", price: 25, needsMilk: false },
                { id:"sandwich", name:"Sandwich Jamon", desc:"Jamon de pavo.", price: 25, needsMilk: false },
                { id:"naranja", name:"Naranja Pelada", desc:"Naranja Importada", price: 30, needsMilk: false }
            ]
        }
    ],

    // Opciones de leche (dos con extra +5)
    milkOptions: [
        { id:"entera", label:"Leche entera", extra: 0 },
        { id:"deslactosada", label:"Deslactosada", extra: 5 },
        { id:"almendra", label:"Almendra", extra: 5 }
    ]
}