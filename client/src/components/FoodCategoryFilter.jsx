import React from 'react'

const FoodCategoryFilter = ({ categories, activeCategory, onSelect }) => {
  const allCategories = ['All', ...categories]

  return (
    <div className='flex gap-2 overflow-x-auto no-scrollbar pb-1'>
      {allCategories.map((cat) => (
        <button
          key={cat}
          onClick={() => onSelect(cat)}
          className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition cursor-pointer active:scale-95
            ${activeCategory === cat
              ? 'bg-primary text-white'
              : 'bg-primary/10 border border-primary/20 text-gray-300 hover:bg-primary/20'
            }`}
        >
          {cat}
        </button>
      ))}
    </div>
  )
}

export default FoodCategoryFilter

