import { Search } from 'lucide-react'
import { Input, type InputProps } from './Input'
export function SearchInput(props: InputProps) {
  return <Input {...props} icon={<Search />} type="search" />
}
