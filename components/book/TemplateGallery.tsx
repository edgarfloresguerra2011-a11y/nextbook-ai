"use client"
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { LayoutTemplate, X } from 'lucide-react'

const TEMPLATES = [
  // 1
  { category: "Recetas (Recipes)", name: "Classic Recipe", html: `<div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; background: #fff;"><h2 style="color: #0f172a; margin-top: 0; text-align: center;">Título de la Receta</h2><div style="display: flex; gap: 20px; margin-top: 20px;"><div style="flex: 1;"><h3 style="color: #334155; border-bottom: 2px solid #fbbf24; padding-bottom: 5px;">Ingredientes</h3><ul style="list-style-type: disc; padding-left: 20px; color: #475569;"><li>Ingrediente 1</li><li>Ingrediente 2</li></ul></div><div style="flex: 2;"><h3 style="color: #334155; border-bottom: 2px solid #fbbf24; padding-bottom: 5px;">Preparación</h3><ol style="padding-left: 20px; color: #475569;"><li>Paso 1</li><li>Paso 2</li></ol></div></div></div><p><br/></p>` },
  // 2
  { category: "Recetas (Recipes)", name: "Modern Card Recipe", html: `<div style="background: #f8fafc; border-radius: 12px; padding: 24px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);"><h2 style="color: #1e293b; font-size: 24px; margin: 0 0 16px 0;">Receta Premium</h2><div style="background: #ffffff; padding: 16px; border-radius: 8px; margin-bottom: 16px;"><h4 style="color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-size: 12px; margin: 0 0 8px 0;">Ingredientes Clave</h4><p style="color: #334155; margin: 0;">Lista separada por comas de ingredientes...</p></div><h4 style="color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-size: 12px; margin: 0 0 8px 0;">Instrucciones</h4><p style="color: #475569; line-height: 1.6;">Escribe los pasos detallados aquí...</p></div><p><br/></p>` },
  // 3
  { category: "Recetas (Recipes)", name: "Visual Hero Recipe", html: `<div style="position: relative; overflow: hidden; border-radius: 16px; margin-bottom: 20px;"><img src="https://image.pollinations.ai/prompt/delicious%20dog%20treats%20baking?width=800&height=400&nologo=true" style="width: 100%; height: auto; display: block;" /><div style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(to top, rgba(0,0,0,0.8), transparent); padding: 30px 20px 20px;"><h2 style="color: #fff; margin: 0;">Galletas Mágicas</h2><p style="color: #fbbf24; margin: 5px 0 0 0;">Tiempo: 30 min | Dificultad: Fácil</p></div></div><p><strong>Ingredientes:</strong></p><ul><li>Item 1</li></ul><p><strong>Instrucciones:</strong></p><ol><li>Paso 1</li></ol><p><br/></p>` },
  // 4
  { category: "Maquetación (Layout)", name: "Chapter Intro Box", html: `<div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0;"><h2 style="color: #d97706; margin-top: 0;">En este capítulo aprenderás:</h2><ul style="color: #78350f;"><li>Concepto clave 1</li><li>Concepto clave 2</li><li>Concepto clave 3</li></ul></div><p><br/></p>` },
  // 5
  { category: "Maquetación (Layout)", name: "Pro Quote Highlight", html: `<blockquote style="font-size: 1.25rem; font-style: italic; color: #475569; border-left: 5px solid #3b82f6; padding-left: 20px; margin: 30px 0;">"El secreto de un buen negocio de repostería canina no es solo la receta, es la pasión y la presentación."</blockquote><p><br/></p>` },
  // 6
  { category: "Recetas (Recipes)", name: "Gourmet Dark Card", html: `<div style="background: #1e293b; color: white; padding: 30px; border-radius: 12px;"><h2 style="color: #fbbf24; font-family: serif; font-size: 28px; margin-bottom: 10px;">Gourmet Dish</h2><p style="color: #94a3b8; font-style: italic;">A fancy treat for special occasions.</p><div style="display: flex; gap: 20px; margin-top: 20px;"><div style="flex: 1; background: #334155; padding: 15px; border-radius: 8px;"><h4 style="color: #fbbf24;">Ingredients</h4><ul><li>Item 1</li><li>Item 2</li></ul></div><div style="flex: 1; background: #334155; padding: 15px; border-radius: 8px;"><h4 style="color: #fbbf24;">Method</h4><ol><li>Step 1</li><li>Step 2</li></ol></div></div></div><p><br/></p>` },
  // 7
  { category: "Recetas (Recipes)", name: "Two-Column Ingredients", html: `<div style="border-top: 2px solid #ef4444; border-bottom: 2px solid #ef4444; padding: 20px 0;"><h2 style="color: #b91c1c; text-align: center; text-transform: uppercase; letter-spacing: 2px;">Fresh Salad</h2><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px;"><div style="background: #fef2f2; padding: 15px; border-radius: 8px;"><h3 style="color: #991b1b; border-bottom: 1px solid #fca5a5; padding-bottom: 5px;">Dry Ingredients</h3><ul style="color: #7f1d1d;"><li>1 cup Quinoa</li><li>1/2 cup Almonds</li></ul></div><div style="background: #fef2f2; padding: 15px; border-radius: 8px;"><h3 style="color: #991b1b; border-bottom: 1px solid #fca5a5; padding-bottom: 5px;">Wet Ingredients</h3><ul style="color: #7f1d1d;"><li>2 tbsp Olive Oil</li><li>1 tbsp Lemon Juice</li></ul></div></div><h3 style="margin-top: 20px; color: #991b1b;">Method</h3><p>Step-by-step instructions go here.</p></div><p><br/></p>` },
  // 8
  { category: "Recetas (Recipes)", name: "Minimalist Steps", html: `<div style="max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; padding: 30px; border-radius: 8px;"><h2 style="font-weight: 300; letter-spacing: 1px; color: #1f2937; text-align: center;">Pour-Over Coffee</h2><div style="margin-top: 30px;"><div style="margin-bottom: 20px; display: flex; align-items: flex-start;"><span style="display: inline-block; width: 30px; height: 30px; background: #1f2937; color: white; border-radius: 50%; text-align: center; line-height: 30px; margin-right: 15px; flex-shrink: 0;">1</span><div><span style="font-weight: bold; color: #111827;">Boil Water</span><p style="color: #4b5563; margin-top: 5px;">Heat water to 205°F.</p></div></div><div style="margin-bottom: 20px; display: flex; align-items: flex-start;"><span style="display: inline-block; width: 30px; height: 30px; background: #1f2937; color: white; border-radius: 50%; text-align: center; line-height: 30px; margin-right: 15px; flex-shrink: 0;">2</span><div><span style="font-weight: bold; color: #111827;">Grind Beans</span><p style="color: #4b5563; margin-top: 5px;">Medium-fine grind, 15 grams.</p></div></div></div></div><p><br/></p>` },
  // 9
  { category: "Recetas (Recipes)", name: "Elegant Pink Dessert", html: `<div style="background-color: #fdf2f8; border: 1px solid #fbcfe8; padding: 40px; border-radius: 12px; text-align: center;"><h1 style="color: #be185d; font-family: serif; font-size: 2.2rem;">Strawberry Macarons</h1><p style="color: #9d174d; font-size: 1.1rem; font-style: italic;">Delicate French pastries with a sweet ganache filling.</p><div style="background: white; padding: 20px; border-radius: 8px; text-align: left; margin-top: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);"><h3 style="color: #be185d;">Ingredients</h3><ul style="color: #831843;"><li>Almond Flour</li><li>Powdered Sugar</li></ul><h3 style="color: #be185d; margin-top: 15px;">Steps</h3><ol style="color: #831843;"><li>Mix well.</li></ol></div></div><p><br/></p>` },
  // 10
  { category: "Recetas (Recipes)", name: "Healthy Green Layout", html: `<div style="border-left: 8px solid #10b981; padding-left: 20px; background: #ecfdf5; padding: 20px; border-radius: 0 8px 8px 0;"><h2 style="color: #047857; margin-top: 0;">Avocado Toast Deluxe</h2><p style="color: #065f46; font-style: italic;">High in healthy fats and fiber.</p><div style="background: #d1fae5; padding: 10px; border-radius: 5px; margin-top: 15px;"><h4 style="color: #10b981; margin: 0;">Nutritional Facts</h4><p style="font-size: 0.9rem; color: #064e3b; margin: 5px 0 0 0;">Calories: 250 | Protein: 10g | Carbs: 20g</p></div><hr style="border-top: 1px dashed #6ee7b7; margin: 15px 0;" /><h3 style="color: #047857;">Instructions</h3><p style="color: #064e3b;">Toast the bread and mash the avocado...</p></div><p><br/></p>` },
  // 11
  { category: "Recetas (Recipes)", name: "Bright Breakfast Card", html: `<div style="background: linear-gradient(135deg, #fef08a 0%, #fde047 100%); padding: 30px; border-radius: 15px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);"><h2 style="color: #854d0e; font-size: 2.2rem; margin: 0; text-shadow: 1px 1px 0px rgba(255,255,255,0.5);">Golden Pancakes</h2><h4 style="color: #a16207; margin-top: 5px;">Fluffy & Sweet</h4><div style="background: rgba(255,255,255,0.8); padding: 20px; border-radius: 10px; margin-top: 20px;"><p style="color: #713f12;"><strong>Yields:</strong> 8 pancakes</p><ul style="color: #713f12;"><li>Flour</li><li>Milk</li><li>Eggs</li></ul><h3 style="color: #854d0e;">How to make:</h3><p style="color: #713f12;">Cook on a hot griddle until bubbly.</p></div></div><p><br/></p>` },
  // 12
  { category: "Recetas (Recipes)", name: "Nutrition Focus Builder", html: `<div style="border: 2px solid #3b82f6; border-radius: 8px; overflow: hidden;"><div style="background: #3b82f6; color: white; padding: 15px; text-align: center;"><h2 style="margin: 0; text-transform: uppercase; letter-spacing: 1px;">Protein Shake Builder</h2></div><div style="padding: 20px; background: #eff6ff;"><div style="display: flex; justify-content: space-between; border-bottom: 1px solid #bfdbfe; padding-bottom: 10px; margin-bottom: 10px; color: #1e3a8a;"><span>Base:</span><strong>Almond Milk</strong></div><div style="display: flex; justify-content: space-between; border-bottom: 1px solid #bfdbfe; padding-bottom: 10px; margin-bottom: 10px; color: #1e3a8a;"><span>Protein:</span><strong>Whey Isolate (30g)</strong></div><div style="display: flex; justify-content: space-between; color: #1e3a8a;"><span>Extras:</span><strong>Spinach, Banana</strong></div></div><div style="padding: 15px; background: white;"><p style="color: #1d4ed8; text-align: center; margin: 0;">Blend for 60 seconds on high.</p></div></div><p><br/></p>` },
  // 13
  { category: "Recetas (Recipes)", name: "Rustic Baking Menu", html: `<div style="background-color: #faf5ff; border: 1px solid #e9d5ff; padding: 40px; font-family: 'Courier New', Courier, monospace;"><h1 style="color: #7e22ce; text-align: center; border-bottom: 2px dashed #d8b4fe; padding-bottom: 15px; text-transform: uppercase;">Sourdough Bread</h1><p style="text-align: center; color: #9333ea; font-style: italic; margin-top: 15px;">Traditional fermented dough.</p><div style="margin-top: 30px;"><h3 style="color: #6b21a8;">Ingredients</h3><ul style="list-style-type: square; color: #581c87;"><li>500g Bread Flour</li><li>350g Water</li><li>100g Starter</li><li>10g Salt</li></ul><h3 style="color: #6b21a8; margin-top: 20px;">Method</h3><p style="color: #581c87;">Autolyse for 1 hour. Fold 4 times. Bake in dutch oven.</p></div></div><p><br/></p>` },
  // 14
  { category: "Recetas (Recipes)", name: "Holiday Feast Table", html: `<div style="background-color: #7f1d1d; color: #fef2f2; padding: 30px; border-radius: 12px; border: 4px double #fca5a5;"><h1 style="text-align: center; font-family: serif; font-size: 2.5rem; color: #fecaca; margin-bottom: 5px;">Roast Turkey</h1><p style="text-align: center; font-style: italic; color: #f87171;">The centerpiece of your holiday table.</p><hr style="border-top: 1px solid #f87171; margin: 20px 0;" /><div style="background: #991b1b; padding: 20px; border-radius: 8px;"><h3 style="color: #fecaca; text-align: center;">The Brine</h3><ul style="color: #fca5a5; text-align: center; list-style: none; padding: 0;"><li>Water & Salt</li><li>Fresh Herbs</li><li>Citrus Peels</li></ul></div><p style="text-align: center; margin-top: 20px;">Roast at 325°F until internal temp reaches 165°F.</p></div><p><br/></p>` },
  // 15
  { category: "Recetas (Recipes)", name: "Cocktail Menu Style", html: `<div style="background: #000; color: #d4af37; padding: 40px; text-align: center; font-family: 'Times New Roman', Times, serif; border: 2px solid #d4af37;"><h1 style="margin: 0; font-size: 3rem; letter-spacing: 5px; text-transform: uppercase;">Old Fashioned</h1><p style="color: #fff; font-size: 1.2rem; margin-top: 10px; font-style: italic;">Classic & Strong</p><div style="width: 50px; height: 2px; background: #d4af37; margin: 20px auto;"></div><ul style="list-style: none; padding: 0; font-size: 1.1rem; line-height: 2;"><li>2 oz Bourbon</li><li>2 dashes Angostura Bitters</li><li>1 Sugar Cube</li><li>Orange Peel</li></ul><p style="color: #fff; margin-top: 30px; font-size: 0.9rem;">Muddle sugar and bitters, add ice, pour bourbon, stir well.</p></div><p><br/></p>` },
  // 16
  { category: "Recetas (Recipes)", name: "Asian Cuisine Split", html: `<div style="border: 1px solid #f87171; background: #fef2f2; padding: 25px; border-radius: 8px;"><h2 style="color: #b91c1c; margin-top: 0; border-left: 5px solid #ef4444; padding-left: 10px; text-transform: uppercase;">Spicy Ramen</h2><p style="color: #7f1d1d; font-style: italic;">Rich broth with handmade noodles.</p><table style="width: 100%; margin-top: 20px; border-collapse: collapse;"><tr style="background: #fca5a5; color: #7f1d1d;"><th style="padding: 10px; text-align: left; border-radius: 4px 0 0 0;">Broth</th><th style="padding: 10px; text-align: left; border-radius: 0 4px 0 0;">Toppings</th></tr><tr><td style="padding: 10px; border-bottom: 1px solid #fecaca; color: #991b1b;">Chicken Stock</td><td style="padding: 10px; border-bottom: 1px solid #fecaca; color: #991b1b;">Chashu Pork</td></tr><tr><td style="padding: 10px; color: #991b1b;">Miso Paste</td><td style="padding: 10px; color: #991b1b;">Soft Boiled Egg</td></tr></table><p style="color: #7f1d1d; margin-top: 20px;">Combine all ingredients and serve piping hot.</p></div><p><br/></p>` },
  // 17
  { category: "Recetas (Recipes)", name: "Vegan Fresh Bowl", html: `<div style="background-color: #f0fdf4; padding: 35px; border-radius: 20px; box-shadow: 0 4px 15px rgba(22, 163, 74, 0.1);"><h1 style="color: #15803d; font-size: 2.4rem; text-align: center; margin-bottom: 5px;">Buddha Bowl</h1><p style="color: #16a34a; text-align: center; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; font-size: 0.8rem;">100% Plant Based</p><div style="display: flex; gap: 20px; margin-top: 30px;"><div style="flex: 1; background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);"><h3 style="color: #15803d; text-align: center; border-bottom: 2px solid #86efac; padding-bottom: 10px;">Grains</h3><ul style="color: #166534; text-align: center; list-style: none; padding: 0;"><li>Brown Rice</li><li>Quinoa</li></ul></div><div style="flex: 1; background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);"><h3 style="color: #15803d; text-align: center; border-bottom: 2px solid #86efac; padding-bottom: 10px;">Veggies</h3><ul style="color: #166534; text-align: center; list-style: none; padding: 0;"><li>Roasted Sweet Potato</li><li>Kale</li></ul></div></div></div><p><br/></p>` },
  // 18
  { category: "Recetas (Recipes)", name: "Kid Friendly Fun", html: `<div style="background: #dbeafe; border: 3px dashed #60a5fa; padding: 30px; border-radius: 20px;"><h1 style="color: #1e3a8a; font-family: 'Comic Sans MS', cursive, sans-serif; text-align: center; font-size: 2.5rem; margin-bottom: 10px;">🍕 Mini Pizzas 🍕</h1><p style="text-align: center; color: #1d4ed8; font-size: 1.2rem;">Super fun and easy to make!</p><div style="background: white; border-radius: 15px; padding: 20px; margin-top: 20px;"><h3 style="color: #2563eb; text-align: center;">What you need:</h3><ul style="color: #1e40af; display: flex; justify-content: space-around; list-style: none; padding: 0; flex-wrap: wrap;"><li>English Muffins</li><li>Tomato Sauce</li><li>Cheese</li></ul><p style="text-align: center; color: #1e40af; margin-top: 20px;"><strong>Ask an adult to help you bake them at 400°F for 10 minutes!</strong></p></div></div><p><br/></p>` },
  // 19
  { category: "Maquetación (Layout)", name: "About The Chef", html: `<div style="display: flex; align-items: center; gap: 20px; background: #f8fafc; padding: 30px; border-radius: 12px; border: 1px solid #e2e8f0; margin: 30px 0;"><div style="width: 120px; height: 120px; border-radius: 50%; background: #cbd5e1; display: flex; align-items: center; justify-content: center; color: #64748b; font-weight: bold; flex-shrink: 0;">[Photo]</div><div><h2 style="margin: 0; color: #0f172a; font-size: 1.8rem;">Chef John Doe</h2><p style="color: #3b82f6; font-weight: bold; margin-top: 5px; text-transform: uppercase; font-size: 0.9rem; letter-spacing: 1px;">Master Baker</p><p style="color: #475569; margin-top: 10px; line-height: 1.6;">With over 20 years of experience in French pastry, John brings a unique perspective to modern baking.</p></div></div><p><br/></p>` },
  // 20
  { category: "Maquetación (Layout)", name: "Bon Appétit End", html: `<div style="text-align: center; padding: 50px 20px; background-color: #fff7ed; border-top: 4px solid #f97316; border-bottom: 4px solid #f97316; margin: 40px 0;"><h1 style="font-size: 3.5rem; color: #c2410c; font-family: 'Brush Script MT', cursive, serif; margin: 0;">Bon Appétit!</h1><p style="color: #ea580c; font-size: 1.2rem; max-width: 500px; margin: 20px auto 0; line-height: 1.6;">We hope you enjoy making this dish as much as we enjoyed creating the recipe for you. Share your results with us!</p></div><p><br/></p>` }
]

export function TemplateGallery({ onSelect }: { onSelect: (html: string) => void }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const triggerBtn = (
    <button onClick={() => setOpen(true)} className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold px-3 py-1.5 rounded-lg shadow-sm hover:shadow-md hover:from-amber-400 hover:to-orange-400 transition-all w-full" title="Plantillas y Maquetas">
      <LayoutTemplate className="w-4 h-4" />
      <span className="text-sm">Plantillas (20)</span>
    </button>
  )

  const modal = open && mounted ? createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-white">
          <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-amber-500" /> Galería de Plantillas Pro
          </h3>
          <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full p-1.5 transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {TEMPLATES.map((t, i) => (
              <div key={i} className="flex flex-col">
                <div className="text-xs uppercase font-bold text-slate-400 ml-1 mb-1">{t.category}</div>
                <button 
                  onClick={() => { onSelect(t.html); setOpen(false); }}
                  className="w-full text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-amber-400 hover:shadow-lg transition-all group flex flex-col h-full"
                >
                  <div className="font-semibold text-slate-700 group-hover:text-amber-600 transition-colors flex-1 text-lg">{t.name}</div>
                  <div className="text-sm text-amber-500 font-medium mt-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                    Insertar diseño <span>→</span>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  ) : null

  return (
    <>
      {triggerBtn}
      {modal}
    </>
  )
}
