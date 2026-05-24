import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import Home from '../views/Home.vue'
import Step from '../views/Step.vue'
import Note from '../views/Note.vue'
import Spot from '../views/Spot.vue'
import Settings from '../views/Settings.vue'

const routes: Array<RouteRecordRaw> = 
[
  {
    path: '/',
    component: Home,
    children: [
      {
        path: '',        
        redirect: '/step'
      },
      {
        path: 'step',   
        component: Step
      },
      {
        path:'note',
        component:Note
      },
      {
        path:'spot',
        component:Spot
      },
      {
        path:'settings',
        component:Settings
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router