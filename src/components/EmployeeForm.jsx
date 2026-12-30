import { useState } from 'react'
import DateField from './DateField.jsx'
import Modal from './Modal.jsx'
import {
  MIN_HIRE_DATE,
  STATUSES,
  cleanEmployee,
  emptyEmployee,
  inputFilters,
  today,
  validateEmployee,
} from '../lib/employee.js'

export default function EmployeeForm({ employee, employees, positions, onSave, onClose }) {
  const [form, setForm] = useState(
    employee
      ? {
          ...employee,
          salary: employee.salary ?? '',
          status: employee.status ?? 'active',
          endDate: employee.endDate ?? '',
        }
      : emptyEmployee,
  )
  const [errors, setErrors] = useState({})

  const others = employees.filter((e) => e.id !== employee?.id)
  const departments = [...new Set(employees.map((e) => e.department).filter(Boolean))]

  function change(name, value) {
    if (inputFilters[name]) value = inputFilters[name](value)
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }

  function submit(event) {
    event.preventDefault()
    const data = cleanEmployee(form, positions, departments)
    const found = validateEmployee(data, others)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) event.currentTarget.elements[first].focus()
    else onSave(data)
  }

  // input: талбарын оронд өөр удирдлага (жишээ нь огноо) тавих бол
  const field = (name, label, props = {}, input) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {input ?? (
        <input
          id={name}
          name={name}
          autoComplete="off"
          value={form[name]}
          onChange={(event) => change(name, event.target.value)}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
          {...props}
        />
      )}
      {errors[name] && (
        <p className="error" id={`${name}-error`}>
          {errors[name]}
        </p>
      )}
    </div>
  )

  return (
    <Modal title={employee ? 'Мэдээлэл засах' : 'Ажилтан нэмэх'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          {field('lastName', 'Овог', { autoFocus: true, maxLength: 40 })}
          {field('firstName', 'Нэр', { maxLength: 40 })}
          {field('position', 'Албан тушаал', { list: 'positions', maxLength: 60 })}
          {field('department', 'Хэлтэс (заавал биш)', { list: 'departments', maxLength: 60 })}
          {field('phone', 'Утас', { type: 'tel', inputMode: 'numeric', placeholder: '99112233' })}
          {field('email', 'Имэйл', { type: 'email', maxLength: 100, placeholder: 'name@company.mn' })}
          {field(
            'hireDate',
            'Ажилд орсон огноо',
            {},
            <DateField
              id="hireDate"
              name="hireDate"
              value={form.hireDate}
              onChange={(value) => change('hireDate', value)}
              min={MIN_HIRE_DATE}
              max={today()}
              invalid={Boolean(errors.hireDate)}
              describedBy={errors.hireDate ? 'hireDate-error' : undefined}
            />,
          )}
          {field('salary', 'Цалин, ₮ (заавал биш)', { inputMode: 'numeric' })}
          {field(
            'status',
            'Төлөв',
            {},
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={(event) => change('status', event.target.value)}
            >
              {Object.entries(STATUSES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>,
          )}
          {form.status === 'ended' &&
            field(
              'endDate',
              'Ажлаас гарсан огноо',
              {},
              <DateField
                id="endDate"
                name="endDate"
                value={form.endDate}
                onChange={(value) => change('endDate', value)}
                min={MIN_HIRE_DATE}
                max={today()}
                invalid={Boolean(errors.endDate)}
                describedBy={errors.endDate ? 'endDate-error' : undefined}
              />,
            )}
        </div>
        <datalist id="positions">
          {positions.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <datalist id="departments">
          {departments.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            Болих
          </button>
          <button type="submit" className="button primary">
            {employee ? 'Хадгалах' : 'Нэмэх'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
