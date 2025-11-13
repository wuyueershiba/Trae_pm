import './App.css'
import { Layout, Typography } from 'antd'
import { useEffect, useState } from 'react'
import Home from './pages/Home'

const { Header, Content } = Layout

// 应用根组件：负责整体布局与路由挂载
/**
 * 应用根组件：布局与头部信息展示
 */
function App() {
  const [clock, setClock] = useState('')
  useEffect(() => {
    function tick() {
      const t = new Date()
      const y = t.getFullYear()
      const m = String(t.getMonth() + 1).padStart(2, '0')
      const d = String(t.getDate()).padStart(2, '0')
      const hh = String(t.getHours()).padStart(2, '0')
      const mm = String(t.getMinutes()).padStart(2, '0')
      const ss = String(t.getSeconds()).padStart(2, '0')
      setClock(`${y}-${m}-${d} ${hh}:${mm}:${ss}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="app-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
          PRD 文档生成工具
        </Typography.Title>
        <Typography.Text style={{ color: '#fff' }}>
          {clock} ｜ 作者：王子良
        </Typography.Text>
      </Header>
      <Content style={{ padding: 24 }}>
        <div className="page-container">
          <Home />
        </div>
      </Content>
    </Layout>
  )
}

export default App
