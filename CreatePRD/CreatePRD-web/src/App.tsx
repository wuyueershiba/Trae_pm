import './App.css'
import { Layout, Menu, Typography } from 'antd'
import { Link, Route, Routes } from 'react-router-dom'
import Home from './pages/Home.tsx'
import Result from './pages/Result.tsx'

const { Header, Content } = Layout

// 应用根组件：负责整体布局与路由挂载
function App() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center' }}>
        <Typography.Title level={4} style={{ color: '#fff', margin: 0, marginRight: 24 }}>
          CreatePRD
        </Typography.Title>
        <Menu theme="dark" mode="horizontal" selectable={false} items={[
          { key: 'home', label: <Link to="/">首页</Link> },
          { key: 'result', label: <Link to="/result">结果</Link> },
        ]} />
      </Header>
      <Content style={{ padding: 24 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/result" element={<Result />} />
        </Routes>
      </Content>
    </Layout>
  )
}

export default App
