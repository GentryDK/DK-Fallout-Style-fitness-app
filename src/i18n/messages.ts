export const messages = {
  zh: {
    common: {
      cancel: '取消',
      save: '保存',
      delete: '删除',
      done: '完成',
      add: '添加',
      noData: '暂无数据'
    },
    tabs: {
      stat: '状态',
      data: '记事',
      spot: '运动',
      settings: '设置'
    },
    settings: {
      title: '设置',
      languageTitle: '语言切换',
      languageDesc: '选择界面语言，当前设置会自动保存',
      chinese: '中文',
      english: '英文'
    },
    step: {
      title: '今日状态',
      todoTitle: '今日待办事项',
      todoEmpty: '暂无任务',
      steps: '今日步数',
      focus: '专注时间',
      sleep: '睡眠',
      workout: '运动',
      stepDesc: '每日活动量',
      focusDesc: '点击开启深度工作',
      focusRunningDesc: '深度工作进行中',
      sleepDesc: '点击设置倒计时',
      sleepRunningDesc: '倒计时进行中',
      workoutDesc: '今日跑步里程',
      pedometerPermission: '请确认权限已开启',
      pedometerFailed: '获取失败'
    },
    focus: {
      lockTitle: '深度工作锁定',
      lockMinutes: '锁定时长（分钟）',
      confirmLock: '确认锁定',
      runningTitle: '深度工作中',
      runningTip: '专注进行中，可随时退出',
      exitLock: '退出锁定',
      finished: '专注时间结束'
    },
    sleep: {
      timerTitle: '睡眠定时器',
      durationHours: '睡眠时长（小时）',
      startCountdown: '开始倒计时',
      floatingLabel: '睡眠倒计时',
      stop: '停止',
      finished: '睡眠倒计时结束'
    },
    note: {
      openRule: '设置轮询任务',
      editDailyTask: '编辑每日任务'
    },
    todo: {
      title: '待办',
      addPlaceholder: '添加任务'
    },
    notePanel: {
      title: '笔记'
    },
    dailyTask: {
      title: '每日任务',
      todo: '待办',
      note: '备注',
      todoPlaceholder: '输入任务内容',
      notePlaceholder: '输入备注内容',
      scheduleRule: '生效规则',
      daily: '每天',
      weekly: '自定义每周',
      configuredTasks: '已设置任务',
      emptyRule: '暂无规则',
      emptyTodo: '（无待办）',
      everyWeek: '每周',
      weekDays: ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    },
    calendar: {
      week: ['日', '一', '二', '三', '四', '五', '六']
    },
    spot: {
      runMode: '跑步模式',
      targetRun: '目标跑',
      freeRun: '自由跑',
      targetKm: '目标公里',
      standby: '待命',
      unsupportedGeo: '设备不支持定位',
      locating: '定位中...',
      gps: 'GPS',
      locationFailed: '定位失败，请检查权限',
      invalidTarget: '请输入有效目标公里数',
      finishedCheckedIn: '已完成并打卡',
      liveData: '实时数据',
      time: '时间',
      distance: '公里',
      speed: '速度',
      targetProgress: '目标进度',
      start: '开始运动',
      pause: '暂停',
      resume: '继续',
      holdToFinish: '长按完成运动',
      holdTip: '长按 1.2 秒保存本次运动并打卡',
      viewHistory: '查看运动历史',
      kmUnit: 'km',
      runModel:"跑步机模式"
    },
    spotHistory: {
      backToTraining: '返回训练',
      calendarTitle: '打卡日历',
      checkedCount: '已打卡天数',
      historyTitle: '历史记录',
      noRecord: '该日期暂无运动记录',
      targetLabel: '目标'
    }
  },
  en: {
    common: {
      cancel: 'Cancel',
      save: 'Save',
      delete: 'Delete',
      done: 'Done',
      add: 'Add',
      noData: 'No data'
    },
    tabs: {
      stat: 'STAT',
      data: 'DATA',
      spot: 'SPOT',
      settings: 'SETTINGS'
    },
    settings: {
      title: 'Settings',
      languageTitle: 'Language',
      languageDesc: 'Select UI language. Your preference is saved automatically.',
      chinese: 'Chinese',
      english: 'English'
    },
    step: {
      title: 'Today Status',
      todoTitle: 'Today Tasks',
      todoEmpty: 'No tasks',
      steps: 'Steps',
      focus: 'Focus Time',
      sleep: 'Sleep',
      workout: 'Workout',
      stepDesc: 'Daily activity',
      focusDesc: 'Tap to start deep work',
      focusRunningDesc: 'Deep work in progress',
      sleepDesc: 'Tap to set countdown',
      sleepRunningDesc: 'Countdown running',
      workoutDesc: 'Today running distance',
      pedometerPermission: 'Please enable pedometer permission',
      pedometerFailed: 'Failed to load'
    },
    focus: {
      lockTitle: 'Deep Work Lock',
      lockMinutes: 'Lock Duration (minutes)',
      confirmLock: 'Confirm Lock',
      runningTitle: 'Deep Working',
      runningTip: 'Stay focused. You can exit anytime.',
      exitLock: 'Exit Lock',
      finished: 'Focus session finished'
    },
    sleep: {
      timerTitle: 'Sleep Timer',
      durationHours: 'Sleep Duration (hours)',
      startCountdown: 'Start Countdown',
      floatingLabel: 'Sleep Countdown',
      stop: 'Stop',
      finished: 'Sleep countdown finished'
    },
    note: {
      openRule: 'Set Recurring Task',
      editDailyTask: 'Edit Daily Task'
    },
    todo: {
      title: 'TODO',
      addPlaceholder: 'Add task'
    },
    notePanel: {
      title: 'NOTE'
    },
    dailyTask: {
      title: 'Daily Mission',
      todo: 'TODO',
      note: 'NOTE',
      todoPlaceholder: 'Enter task content',
      notePlaceholder: 'Enter note content',
      scheduleRule: 'Schedule',
      daily: 'Daily',
      weekly: 'Weekly Custom',
      configuredTasks: 'Configured Tasks',
      emptyRule: 'No rules',
      emptyTodo: '(No TODO)',
      everyWeek: 'Weekly',
      weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    },
    calendar: {
      week: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    },
    spot: {
      runMode: 'RUN MODE',
      targetRun: 'Target Run',
      freeRun: 'Free Run',
      targetKm: 'Target KM',
      standby: 'Standby',
      unsupportedGeo: 'Geolocation unsupported on this device',
      locating: 'Locating...',
      gps: 'GPS',
      locationFailed: 'Location failed, please check permissions',
      invalidTarget: 'Please input a valid target distance',
      finishedCheckedIn: 'Completed and checked in',
      liveData: 'LIVE DATA',
      time: 'Time',
      distance: 'Distance',
      speed: 'Pace',
      targetProgress: 'Target Progress',
      start: 'Start',
      pause: 'Pause',
      resume: 'Resume',
      holdToFinish: 'Hold to finish',
      holdTip: 'Hold 1.2s to save this workout and check in',
      viewHistory: 'View History',
      kmUnit: 'km',
      runModel:"tread mill"
    },
    spotHistory: {
      backToTraining: 'Back to Training',
      calendarTitle: 'CHECK-IN CALENDAR',
      checkedCount: 'Check-in days',
      historyTitle: 'History',
      noRecord: 'No records on this date',
      targetLabel: 'Target'
    }
  }
} as const
