import { Card, Typography } from 'antd'

// 结果页面组件：用于后续展示生成的下载链接与预览入口
function Result() {
  return (
    <Card>
      <Typography.Title level={3}>生成结果</Typography.Title>
      <Typography.Paragraph>
        暂无内容～待功能开发后，将在此处显示 Word/PDF 的下载与预览。
      </Typography.Paragraph>
    </Card>
  )
}

export default Result
