import { Card, Typography } from 'antd'

// 首页页面组件：用于后续放置 PRD 表单入口
function Home() {
  return (
    <Card>
      <Typography.Title level={3}>产品需求文档生成器</Typography.Title>
      <Typography.Paragraph>
        环境已就绪～稍后将在此处提供标题、背景、目的、功能需求的录入表单。
      </Typography.Paragraph>
    </Card>
  )
}

export default Home
