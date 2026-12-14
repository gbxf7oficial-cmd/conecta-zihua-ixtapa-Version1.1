
window.NEGOCIO_ACTUAL = {
  id: "tortas-lokas",
  titulo: "Tortas Lokas",
  categoria: "Comida",
  ubicacion: "Zihuatanejo, Guerrero",
  mapaUrl: "https://maps.app.goo.gl/z3MfeMPsRNsosLoF6",
  whatsapp: "527551087895",
  imagen: "https://menu.restaurantguru.com/m8/menu-Tortas-Locas.jpg",
  descripcion: "Consulta nuestro menú, personaliza tus tortas y prepara tu pedido.",
  resenas: [],

  mensajePrecioPendiente:
    "¡Gracias por elegir Tortas Lokas! El precio de este producto depende de tu selección. Confirma el costo directamente con el negocio antes de finalizar tu pedido.",

  menu: [
    {
      id: "torta-jamon",
      nombre: "Torta de jamón",
      descripcion: "Torta preparada de jamón.",
      precio: 35
    },
    {
      id: "torta-salchicha",
      nombre: "Torta de salchicha",
      descripcion: "Torta preparada de salchicha.",
      precio: 40
    },
    {
      id: "torta-jamon-salchicha",
      nombre: "Torta jamón/salchicha",
      descripcion: "Jamón y salchicha.",
      precio: 50
    },
    {
      id: "torta-rusa",
      nombre: "Torta rusa",
      descripcion: "Pierna y milanesa.",
      precio: 80
    },
    {
      id: "torta-cubana",
      nombre: "Torta cubana",
      descripcion: "Pierna, jamón y salchicha.",
      precio: 65
    },
    {
      id: "torta-hawaiana",
      nombre: "Torta hawaiana",
      descripcion: "Piña, salchicha y jamón.",
      precio: 60
    },
    {
      id: "torta-choriqueso",
      nombre: "Torta choriqueso",
      descripcion: "Chorizo y queso.",
      precio: 65
    },
    {
      id: "torta-milanesa-res",
      nombre: "Torta milanesa de res",
      descripcion: "Milanesa de res.",
      precio: 80
    },
    {
      id: "torta-tres-quesos",
      nombre: "Torta de 3 quesos",
      descripcion: "Manchego, amarillo y Oaxaca.",
      precio: 60
    },
    {
      id: "torta-loka",
      nombre: "Torta loka",
      descripcion: "Milanesa, pierna, salchicha, jamón y queso.",
      precio: 70
    },
    {
      id: "torta-chilanga",
      nombre: "Torta chilanga",
      descripcion: "Milanesa, chorizo, manchego y Oaxaca.",
      precio: 80
    },
    {
      id: "paquete-loko",
      nombre: "Paquete loko",
      descripcion: "Torta loka, papas y refresco.",
      precio: null,
      precioPendiente: true,
      mensajePrecio:
        "El precio del Paquete Loko debe confirmarse con Tortas Lokas.",
      opciones: [
        {
          nombre: "Torta loka",
          tipo: "incluido",
          ingredientes: [
            "Milanesa",
            "Pierna",
            "Salchicha",
            "Jamón",
            "Queso"
          ]
        },
        {
          nombre: "Papas",
          tipo: "incluido",
          ingredientes: []
        },
        {
          nombre: "Refresco",
          tipo: "incluido",
          ingredientes: []
        }
      ]
    },
    {
      id: "torta-mega-loka",
      nombre: "Torta mega loka",
      descripcion: "Milanesa, chorizo, salchicha, jamón y 3 quesos.",
      precio: 80
    },
    {
      id: "torta-oaxaquena",
      nombre: "Torta oaxaqueña",
      descripcion: "Milanesa con piña.",
      precio: 80
    },
    {
      id: "torta-costena",
      nombre: "Torta costeña",
      descripcion: "Milanesa de res, chorizo y pierna.",
      precio: 80
    },
    {
      id: "torta-pirata",
      nombre: "Torta pirata",
      descripcion: "Huevo, milanesa, pierna, salchicha y jamón.",
      precio: 80
    },
    {
      id: "torta-nortena",
      nombre: "Torta norteña",
      descripcion: "Chorizo y pierna.",
      precio: 65
    },
    {
      id: "torta-michoacana",
      nombre: "Torta michoacana",
      descripcion: "Chorizo, huevo y pierna.",
      precio: 70
    },
    {
      id: "torta-mexicana",
      nombre: "Torta mexicana",
      descripcion: "Salchicha y pierna.",
      precio: 60
    },
    {
      id: "torta-brasilena",
      nombre: "Torta brasileña",
      descripcion: "Milanesa, chorizo, salchicha y manchego.",
      precio: 80
    },
    {
      id: "torta-saltillo",
      nombre: "Torta Saltillo",
      descripcion: "Huevo con chorizo.",
      precio: 65
    },
    {
      id: "torta-chuleton",
      nombre: "Torta chuletón",
      descripcion: "Bistec de puerco, queso y piña.",
      precio: 75
    },
    {
      id: "torta-a-mi-gusto",
      nombre: "Torta a mi gusto",
      descripcion: "Personaliza tu torta seleccionando los ingredientes que quieras.",
      precio: null,
      precioPendiente: true,
      mensajePrecio:
        "El precio de tu Torta a mi gusto depende de los ingredientes seleccionados. ¡Consulta el costo con Tortas Lokas!",
      opciones: [
        {
          nombre: "Ingredientes",
          tipo: "multiple",
          seleccionMinima: 1,
          ingredientes: [
            "Jamón",
            "Salchicha",
            "Pierna",
            "Milanesa",
            "Chorizo",
            "Huevo",
            "Bistec de puerco",
            "Queso manchego",
            "Queso amarillo",
            "Queso Oaxaca",
            "Piña"
          ]
        }
      ]
    }
  ]
};
