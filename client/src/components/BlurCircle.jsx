import { useAppContext } from '../context/AppContext'

const BlurCircle = ({top = "auto", left = "auto", right = "auto", bottom = "auto"}) => {
  const { theme } = useAppContext()
  return (
    <div className={`absolute -z-50 h-58 w-58 aspect-square rounded-full blur-3xl ${theme === 'light' ? 'bg-primary/15' : 'bg-primary/30'}`} 
    style={{top: top, left: left, right: right, bottom: bottom }}>
      
    </div>
  )
}

export default BlurCircle
